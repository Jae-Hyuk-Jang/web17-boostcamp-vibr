import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryObserver, type QueryClient, type QueryKey } from '@tanstack/react-query';
import type { GetPlaylistDetailResDto, MusicResponseDto } from '@repo/dto';
import { MusicProvider, PlaylistVisibility } from '@repo/dto/values';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import { feedKeys, playlistKeys, postKeys, profileKeys } from '@/services/cache/queryKeys';
import {
  useAddPlaylistMusics,
  useCreatePlaylist,
  useDeletePlaylist,
  usePlaylistDetail,
  useRenamePlaylist,
  useUpdatePlaylistMusics,
} from './playlist';

jest.mock('@/services/api/internal/playlist', () => ({
  getAllPlaylists: jest.fn(),
  getPlaylistDetail: jest.fn(),
  createPlaylist: jest.fn(),
  updatePlaylistTitle: jest.fn(),
  deletePlaylist: jest.fn(),
  addMusicsToPlaylist: jest.fn(),
  updatePlaylistMusics: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const api = jest.requireMock('@/services/api/internal/playlist') as {
  getAllPlaylists: jest.Mock;
  getPlaylistDetail: jest.Mock;
  createPlaylist: jest.Mock;
  updatePlaylistTitle: jest.Mock;
  deletePlaylist: jest.Mock;
  addMusicsToPlaylist: jest.Mock;
  updatePlaylistMusics: jest.Mock;
};

const music = (id: string): MusicResponseDto => ({
  id,
  title: `곡 ${id}`,
  artistName: '가수',
  albumCoverUrl: `cover-${id}`,
  trackUri: `uri-${id}`,
  provider: MusicProvider.ITUNES,
  durationMs: 1000,
});

const PLAYLIST_ID = 'pl-1';

/** 플레이리스트와 관련된 화면의 캐시. 이름은 테스트 결과를 읽기 쉽게 하려는 것 */
const RELATED_CACHES: Record<string, QueryKey> = {
  '보관함 목록': playlistKeys.mine(),
  '플레이리스트 상세': playlistKeys.detail(PLAYLIST_ID),
  '게시글 상세': postKeys.detail('post-1'),
  '피드 선반': feedKeys.shelves(),
  '프로필 게시물 목록': profileKeys.posts('user-1'),
};

const seedCaches = (queryClient: QueryClient) => {
  Object.values(RELATED_CACHES).forEach((queryKey) => queryClient.setQueryData(queryKey, { seeded: true }));
  queryClient.setQueryData<GetPlaylistDetailResDto>(playlistKeys.detail(PLAYLIST_ID), {
    id: PLAYLIST_ID,
    title: '옛 제목',
    description: null,
    coverImageUrls: ['cover-s1'],
    visibility: PlaylistVisibility.PUBLIC,
    musics: [music('s1'), music('s2')],
  });
};

const invalidatedCaches = (queryClient: QueryClient) =>
  Object.entries(RELATED_CACHES)
    .filter(([, queryKey]) => queryClient.getQueryState(queryKey)?.isInvalidated)
    .map(([name]) => name);

const detailOf = (queryClient: QueryClient) => queryClient.getQueryData<GetPlaylistDetailResDto>(playlistKeys.detail(PLAYLIST_ID));

const setup = <T>(useHook: () => T) => {
  const queryClient = createTestQueryClient();
  seedCaches(queryClient);
  const { result } = renderHook(useHook, { wrapper: createQueryClientWrapper(queryClient) });
  return { queryClient, result };
};

describe('플레이리스트 변경 훅 — 바꾼 뒤 갱신되는 캐시', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('[경우 2] 이름을 바꾸면 상세 제목을 바로 고치고, 보관함·게시글 상세·피드·프로필을 갱신한다', async () => {
    api.updatePlaylistTitle.mockResolvedValue(undefined);
    const { queryClient, result } = setup(() => useRenamePlaylist(PLAYLIST_ID));
    const onSuccess = jest.fn();

    act(() => result.current.renamePlaylist('새 제목', { onSuccess }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(api.updatePlaylistTitle).toHaveBeenCalledWith(PLAYLIST_ID, { title: '새 제목' });
    expect(detailOf(queryClient)?.title).toBe('새 제목');
    expect(invalidatedCaches(queryClient)).toEqual(['보관함 목록', '게시글 상세', '피드 선반', '프로필 게시물 목록']);
  });

  it('같은 플레이리스트의 이름 바꾸기가 진행 중이면, 같은 틱에 다시 불러도 요청을 한 번만 보낸다', async () => {
    api.updatePlaylistTitle.mockResolvedValue(undefined);
    const { result } = setup(() => useRenamePlaylist(PLAYLIST_ID));

    act(() => {
      result.current.renamePlaylist('첫 제목');
      result.current.renamePlaylist('두 번째 제목');
    });

    await waitFor(() => expect(api.updatePlaylistTitle).toHaveBeenCalledTimes(1));
    expect(api.updatePlaylistTitle).toHaveBeenCalledWith(PLAYLIST_ID, { title: '첫 제목' });
  });

  it('[경우 2] 곡 순서를 바꾸면 상세에 바로 반영하고, 커버는 다음에 다시 받도록 상세를 오래된 것으로 표시한다', async () => {
    api.updatePlaylistMusics.mockResolvedValue(undefined);
    const { queryClient, result } = setup(useUpdatePlaylistMusics);

    await act(() => result.current.mutateAsync({ playlistId: PLAYLIST_ID, musics: [music('s2'), music('s1')] }));

    expect(api.updatePlaylistMusics).toHaveBeenCalledWith(PLAYLIST_ID, { musicIds: ['s2', 's1'] });
    expect(detailOf(queryClient)?.musics.map((m) => m.id)).toEqual(['s2', 's1']);
    expect(invalidatedCaches(queryClient)).toEqual(['보관함 목록', '플레이리스트 상세', '게시글 상세', '피드 선반', '프로필 게시물 목록']);
  });

  it('곡 순서를 바꿔도 열려 있는 화면의 상세는 다시 받지 않는다(연달아 바꿀 때 이전 순서로 되돌아가 보이지 않게)', async () => {
    api.updatePlaylistMusics.mockResolvedValue(undefined);
    const { queryClient, result } = setup(useUpdatePlaylistMusics);
    const fetchDetail = jest.fn();
    // 열려 있는 편집 모달처럼 상세를 구독한다
    const unsubscribe = new QueryObserver(queryClient, {
      queryKey: playlistKeys.detail(PLAYLIST_ID),
      queryFn: fetchDetail,
      staleTime: Infinity,
    }).subscribe(() => undefined);

    await act(() => result.current.mutateAsync({ playlistId: PLAYLIST_ID, musics: [music('s2'), music('s1')] }));

    expect(fetchDetail).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('상세를 다시 받는 중에 곡 순서를 바꾸면, 늦게 도착한 옛 응답이 바꾼 순서를 덮지 않는다', async () => {
    api.updatePlaylistMusics.mockResolvedValue(undefined);
    const { queryClient, result } = setup(useUpdatePlaylistMusics);
    const oldDetail = detailOf(queryClient)!;
    let resolveOldFetch: (detail: GetPlaylistDetailResDto) => void = () => undefined;
    const fetchDetail = jest.fn(
      () =>
        new Promise<GetPlaylistDetailResDto>((resolve) => {
          resolveOldFetch = resolve;
        }),
    );
    // 열려 있는 편집 모달처럼 상세를 구독하고, 창 포커스 때처럼 다시 받기를 시작해 둔다
    const unsubscribe = new QueryObserver(queryClient, {
      queryKey: playlistKeys.detail(PLAYLIST_ID),
      queryFn: fetchDetail,
      staleTime: Infinity,
    }).subscribe(() => undefined);
    void queryClient.invalidateQueries({ queryKey: playlistKeys.detail(PLAYLIST_ID) });
    await waitFor(() => expect(fetchDetail).toHaveBeenCalledTimes(1));

    await act(() => result.current.mutateAsync({ playlistId: PLAYLIST_ID, musics: [music('s2'), music('s1')] }));
    await act(async () => {
      resolveOldFetch(oldDetail);
      await Promise.resolve();
    });

    expect(detailOf(queryClient)?.musics.map((m) => m.id)).toEqual(['s2', 's1']);
    unsubscribe();
  });

  it('곡 순서 변경이 실패하면 화면에 반영한 순서를 되돌린다', async () => {
    api.updatePlaylistMusics.mockRejectedValue(new Error('fail'));
    const { queryClient, result } = setup(useUpdatePlaylistMusics);

    await act(() => result.current.mutateAsync({ playlistId: PLAYLIST_ID, musics: [music('s2'), music('s1')] }).catch(() => undefined));

    expect(detailOf(queryClient)?.musics.map((m) => m.id)).toEqual(['s1', 's2']);
    expect(invalidatedCaches(queryClient)).toEqual([]);
  });

  it('실패한 변경 뒤에 다른 변경이 곡 목록을 또 바꿨으면, 실패해도 그 목록을 그대로 둔다', async () => {
    let rejectFirst: (error: Error) => void = () => undefined;
    api.updatePlaylistMusics
      .mockImplementationOnce(
        () =>
          new Promise<void>((_resolve, reject) => {
            rejectFirst = reject;
          }),
      )
      .mockResolvedValueOnce(undefined);
    const { queryClient, result } = setup(useUpdatePlaylistMusics);

    let first: Promise<unknown> = Promise.resolve();
    await act(async () => {
      first = result.current.mutateAsync({ playlistId: PLAYLIST_ID, musics: [music('s2'), music('s1')] }).catch(() => undefined);
      await Promise.resolve();
    });
    await act(() => result.current.mutateAsync({ playlistId: PLAYLIST_ID, musics: [music('s2')] }));
    await act(async () => {
      rejectFirst(new Error('fail'));
      await first;
    });

    expect(detailOf(queryClient)?.musics.map((m) => m.id)).toEqual(['s2']);
  });

  it('[경우 2] 곡을 추가하면 서버가 저장한 곡을 상세에 붙이고 관련 캐시를 갱신한다', async () => {
    api.addMusicsToPlaylist.mockResolvedValue({ addedMusics: [music('s3')] });
    const { queryClient, result } = setup(useAddPlaylistMusics);

    await act(() => result.current.mutateAsync({ playlistId: PLAYLIST_ID, musics: [{ ...music('s3'), id: undefined }] }));

    expect(detailOf(queryClient)?.musics.map((m) => m.id)).toEqual(['s1', 's2', 's3']);
    expect(invalidatedCaches(queryClient)).toEqual(['보관함 목록', '플레이리스트 상세', '게시글 상세', '피드 선반', '프로필 게시물 목록']);
  });

  it('플레이리스트를 지우면 관련 캐시를 갱신하되, 지운 플레이리스트의 상세는 다시 받지 않는다', async () => {
    api.deletePlaylist.mockResolvedValue(undefined);
    const { queryClient, result } = setup(useDeletePlaylist);

    await act(() => result.current.mutateAsync(PLAYLIST_ID));

    expect(api.deletePlaylist).toHaveBeenCalledWith(PLAYLIST_ID);
    expect(invalidatedCaches(queryClient)).toEqual(['보관함 목록', '게시글 상세', '피드 선반', '프로필 게시물 목록']);
  });

  it('새 비공개 플레이리스트를 만들면 보관함 목록만 갱신한다', async () => {
    api.createPlaylist.mockResolvedValue({ id: 'pl-new', title: '새 플레이리스트' });
    const { queryClient, result } = setup(useCreatePlaylist);

    await act(() => result.current.mutateAsync());

    expect(invalidatedCaches(queryClient)).toEqual(['보관함 목록']);
  });
});

const mockDetail = (overrides: Partial<GetPlaylistDetailResDto> = {}): GetPlaylistDetailResDto => ({
  id: 'pl-1',
  title: '내 플레이리스트',
  description: null,
  coverImageUrls: [],
  visibility: PlaylistVisibility.PRIVATE,
  musics: [],
  ...overrides,
});

describe('usePlaylistDetail — 공용 쿼리 훅 (playlist-detail-caching #188)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('마운트되면 getPlaylistDetail을 playlistId로 1회 호출해 결과를 반환한다', async () => {
    const detail = mockDetail();
    api.getPlaylistDetail.mockResolvedValue(detail);

    const { result } = renderHook(() => usePlaylistDetail('pl-1'), { wrapper: createQueryClientWrapper() });

    await waitFor(() => expect(result.current.data).toEqual(detail));
    expect(api.getPlaylistDetail).toHaveBeenCalledWith('pl-1');
    expect(api.getPlaylistDetail).toHaveBeenCalledTimes(1);
  });

  it('실패 시 isError가 true가 된다', async () => {
    api.getPlaylistDetail.mockRejectedValue(new Error('network error'));

    const { result } = renderHook(() => usePlaylistDetail('pl-1'), { wrapper: createQueryClientWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('enabled: false면 fetch하지 않는다', () => {
    const { result } = renderHook(() => usePlaylistDetail('pl-1', false), { wrapper: createQueryClientWrapper() });

    expect(result.current.isPending).toBe(true);
    expect(api.getPlaylistDetail).not.toHaveBeenCalled();
  });

  it('staleTime(60초) 내에는 같은 playlistId를 다시 마운트해도 재요청하지 않는다 — 캐시 공유 계약', async () => {
    const queryClient = createTestQueryClient();
    const detail = mockDetail();
    api.getPlaylistDetail.mockResolvedValue(detail);

    const { result: first, unmount } = renderHook(() => usePlaylistDetail('pl-1'), { wrapper: createQueryClientWrapper(queryClient) });
    await waitFor(() => expect(first.current.data).toEqual(detail));
    unmount();

    const { result: second } = renderHook(() => usePlaylistDetail('pl-1'), { wrapper: createQueryClientWrapper(queryClient) });

    expect(second.current.data).toEqual(detail);
    expect(api.getPlaylistDetail).toHaveBeenCalledTimes(1);
  });

  it('playlistKeys.detail는 playlistId별로 구분된 키를 만든다', () => {
    expect(playlistKeys.detail('pl-1')).toEqual(['playlist', 'detail', 'pl-1']);
    expect(playlistKeys.detail('pl-2')).toEqual(['playlist', 'detail', 'pl-2']);
  });
});
