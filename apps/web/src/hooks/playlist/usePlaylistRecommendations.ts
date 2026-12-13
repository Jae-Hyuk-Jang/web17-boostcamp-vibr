'use client';

import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { GetAllPlaylistsResDto, GetPlaylistDetailResDto } from '@repo/dto';
import { playlistDetailQuery, usePlaylists } from '@/queries/playlist';

export type PlaylistBrief = GetAllPlaylistsResDto['playlists'][number];
export type PlaylistDetail = Pick<GetPlaylistDetailResDto, 'id' | 'title' | 'musics'>;

/** error는 목록을 한 번도 받지 못했을 때다. 받은 목록이 있으면 다시 받기가 실패해도 success로 두고 그 목록을 보여 준다 */
export type ListStatus = 'idle' | 'loading' | 'success' | 'error';

type Options = {
  /**
   * 추천 영역이 활성화될 때만 true로 넘긴다.
   * 예: "드롭다운 열림 + 검색어 없음" 상태에서만 로드
   */
  enabled: boolean;
};

type State = {
  status: ListStatus;
  briefs: PlaylistBrief[];
  errorMessage: string | null;

  isFetching: boolean;
  selectedPlaylistId: string | null;

  refetch: () => Promise<void>;
  selectPlaylist: (playlistId: string) => Promise<PlaylistDetail | null>;
};

const LIST_ERROR_MESSAGE = '플레이리스트를 불러오지 못했습니다.';
const DETAIL_ERROR_MESSAGE = '플레이리스트 상세를 불러오지 못했습니다.';

const toListStatus = (enabled: boolean, query: { isPending: boolean; isError: boolean; data: unknown }): ListStatus => {
  if (!enabled) return 'idle';
  if (query.isPending) return 'loading';
  return query.isError && query.data === undefined ? 'error' : 'success';
};

export const usePlaylistRecommendations = ({ enabled }: Options): State => {
  const query = usePlaylists(enabled);
  const queryClient = useQueryClient();

  const [detailErrorMessage, setDetailErrorMessage] = useState<string | null>(null);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);

  const status = toListStatus(enabled, query);
  const briefs = query.data ?? [];
  const errorMessage = detailErrorMessage ?? (status === 'error' ? LIST_ERROR_MESSAGE : null);

  const { refetch: queryRefetch } = query;
  const refetch = useCallback(async () => {
    setDetailErrorMessage(null);
    await queryRefetch();
  }, [queryRefetch]);

  // PlaylistDetailModal(#189~#193)과 같은 캐시(playlistKeys.detail)를 재사용한다 — 컴포넌트 마운트에
  // 종속되지 않는 사용자 액션(추천 드롭다운 선택)이므로 useQuery 대신 ensureQueryData를 쓴다.
  const selectPlaylist = useCallback(
    async (playlistId: string): Promise<PlaylistDetail | null> => {
      setSelectedPlaylistId(playlistId);
      setDetailErrorMessage(null);

      try {
        const detail = await queryClient.ensureQueryData(playlistDetailQuery(playlistId));
        return { id: detail.id, title: detail.title, musics: detail.musics };
      } catch {
        setDetailErrorMessage(DETAIL_ERROR_MESSAGE);
        return null;
      } finally {
        setSelectedPlaylistId(null);
      }
    },
    [queryClient],
  );

  return {
    status,
    briefs,
    errorMessage,
    isFetching: query.isFetching,
    selectedPlaylistId,
    refetch,
    selectPlaylist,
  };
};
