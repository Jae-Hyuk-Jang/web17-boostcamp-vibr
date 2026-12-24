'use client';

import { queryOptions, useIsMutating, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { GetPlaylistDetailResDto, MusicRequestDto, MusicResponseDto } from '@repo/dto';
import {
  addMusicsToPlaylist,
  updatePlaylistMusics,
  createPlaylist,
  deletePlaylist,
  updatePlaylistTitle,
  getAllPlaylists,
  getPlaylistDetail,
} from '@/services/api/internal/playlist';
import { invalidationTargets, playlistKeys } from '@/services/cache/queryKeys';
import { invalidateTargets } from '@/services/cache/invalidateTargets';

/*
 * 플레이리스트 서버 데이터를 읽고 바꾸는 훅. 화면은 이 파일의 훅을 쓰고 플레이리스트 API를 직접 부르지 않는다.
 * - 바꾸는 훅은 바뀐 플레이리스트 자신의 상세 캐시를 바로 고치고, 열린 화면의 상세를 다시 받지 않는다.
 * - 그 밖에 영향을 받는 캐시(보관함, 게시글 상세, 피드, 프로필)는 invalidationTargets대로 갱신하고,
 *   갱신이 끝나야 mutation이 끝난다.
 * - 실패 알림은 공용 오류 처리(queryClient.ts)가 meta.errorMessage로 한 번 띄운다.
 */

// 읽기

/**
 * 플레이리스트 상세 조회 설정. usePlaylistDetail과 화면 밖 조회(ensureQueryData)가 같이 쓴다.
 * 같은 플레이리스트를 다른 곳에서 다시 열어도 앱 기본값(queryClient.ts의 staleTime, 60초) 동안은 다시 받지 않는다
 */
export const playlistDetailQuery = (playlistId: string) =>
  queryOptions({
    queryKey: playlistKeys.detail(playlistId),
    queryFn: () => getPlaylistDetail(playlistId),
  });

/** 로그인한 사용자의 플레이리스트 목록(보관함) */
export const usePlaylists = (enabled: boolean = true) =>
  useQuery({
    queryKey: playlistKeys.mine(),
    queryFn: getAllPlaylists,
    enabled,
  });

/** 플레이리스트 상세 */
export const usePlaylistDetail = (playlistId: string, enabled: boolean = true) =>
  useQuery({
    ...playlistDetailQuery(playlistId),
    enabled: enabled && Boolean(playlistId),
  });

// 바꾸기

/**
 * 바뀐 플레이리스트 자신의 상세 캐시를 고친다. 진행 중인 상세 조회(창 포커스 때 다시 받기 등)를 먼저 취소해,
 * 늦게 도착한 옛 응답이 방금 고친 값을 덮지 않게 한다.
 */
const updateDetail = async (queryClient: QueryClient, playlistId: string, update: (prev: GetPlaylistDetailResDto) => GetPlaylistDetailResDto) => {
  const queryKey = playlistKeys.detail(playlistId);
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData<GetPlaylistDetailResDto>(queryKey, (prev) => (prev ? update(prev) : prev));
};

/**
 * 커버처럼 서버가 곡 목록으로 계산하는 값은 지금 열린 화면에서 다시 받지 않고, 다음에 쓸 때 다시 받도록 표시만 한다.
 * 바로 다시 받으면 곡 순서를 연달아 바꿀 때 서버에 아직 반영되지 않은 이전 순서로 잠깐 되돌아가 보일 수 있다.
 */
const markDetailStale = (queryClient: QueryClient, playlistId: string) =>
  queryClient.invalidateQueries({ queryKey: playlistKeys.detail(playlistId), refetchType: 'none' });

/** 새 비공개 플레이리스트 만들기 */
export const useCreatePlaylist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => createPlaylist(),
    meta: { errorMessage: '플레이리스트를 만들지 못했습니다.' },
    onSuccess: () => invalidateTargets(queryClient, invalidationTargets.playlistCreated()),
  });
};

/**
 * 플레이리스트 이름 바꾸기. 같은 플레이리스트의 이름 바꾸기가 진행 중이면 무시한다.
 * 진행 중 여부는 요청을 보내는 순간 기록되므로, Enter를 빠르게 두 번 눌러도 한 번만 보낸다.
 */
export const useRenamePlaylist = (playlistId: string) => {
  const queryClient = useQueryClient();
  const isPending = useIsMutating({ mutationKey: playlistKeys.rename(playlistId) }) > 0;

  const { mutate } = useMutation({
    mutationKey: playlistKeys.rename(playlistId),
    mutationFn: (title: string) => updatePlaylistTitle(playlistId, { title }),
    meta: { errorMessage: '플레이리스트 이름을 바꾸지 못했습니다.' },
    onSuccess: async (_data, title) => {
      await updateDetail(queryClient, playlistId, (prev) => ({ ...prev, title }));
      await invalidateTargets(queryClient, invalidationTargets.playlistChanged());
    },
  });

  const renamePlaylist = (title: string, options?: { onSuccess?: () => void }) => {
    if (queryClient.isMutating({ mutationKey: playlistKeys.rename(playlistId) }) > 0) return;
    mutate(title, options);
  };

  return { renamePlaylist, isPending };
};

/** 플레이리스트 삭제 */
export const useDeletePlaylist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (playlistId: string) => deletePlaylist(playlistId),
    meta: { errorMessage: '플레이리스트를 삭제하지 못했습니다.' },
    onSuccess: () => invalidateTargets(queryClient, invalidationTargets.playlistChanged()),
  });
};

/** 플레이리스트에 곡 추가. 서버가 저장한 곡(id 포함)을 받아야 해서 낙관적 업데이트를 하지 않는다 */
export const useAddPlaylistMusics = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ playlistId, musics }: { playlistId: string; musics: MusicRequestDto[] }) => addMusicsToPlaylist(playlistId, { musics }),
    meta: { errorMessage: '플레이리스트에 곡을 저장하지 못했습니다.' },
    onSuccess: async ({ addedMusics }, { playlistId }) => {
      await updateDetail(queryClient, playlistId, (prev) => ({ ...prev, musics: [...prev.musics, ...addedMusics] }));
      void markDetailStale(queryClient, playlistId);
      await invalidateTargets(queryClient, invalidationTargets.playlistChanged());
    },
  });
};

const idsOf = (musics: MusicResponseDto[]) => musics.map((music) => music.id).join(',');

/**
 * 곡 순서 변경과 곡 삭제. 남길 곡 목록 전체를 순서대로 보낸다.
 * 화면에 바로 반영하고(낙관적 업데이트), 실패하면 이 요청 전의 목록으로 되돌린다. 그 사이 다른 변경이 목록을
 * 또 바꿨으면(연달아 옮기기) 그 목록을 둔다. 캐시의 목록은 구조 공유로 새 배열이 될 수 있어 곡 id 순서로 비교한다.
 */
export const useUpdatePlaylistMusics = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ playlistId, musics }: { playlistId: string; musics: MusicResponseDto[] }) =>
      updatePlaylistMusics(playlistId, { musicIds: musics.map((music) => music.id) }),
    meta: { errorMessage: '곡 목록을 바꾸지 못했습니다.' },
    onMutate: async ({ playlistId, musics }) => {
      let prevMusics: MusicResponseDto[] | undefined;
      await updateDetail(queryClient, playlistId, (prev) => {
        prevMusics = prev.musics;
        return { ...prev, musics };
      });
      return { prevMusics };
    },
    onError: (_error, { playlistId, musics }, context) => {
      const prevMusics = context?.prevMusics;
      if (!prevMusics) return;
      queryClient.setQueryData<GetPlaylistDetailResDto>(playlistKeys.detail(playlistId), (detail) =>
        detail && idsOf(detail.musics) === idsOf(musics) ? { ...detail, musics: prevMusics } : detail,
      );
    },
    onSuccess: (_data, { playlistId }) => {
      void markDetailStale(queryClient, playlistId);
      return invalidateTargets(queryClient, invalidationTargets.playlistChanged());
    },
  });
};
