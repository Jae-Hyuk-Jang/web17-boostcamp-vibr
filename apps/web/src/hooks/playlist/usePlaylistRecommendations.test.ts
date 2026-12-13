import { act } from 'react';
import { renderHook, waitFor } from '@testing-library/react';

import { usePlaylistRecommendations } from './usePlaylistRecommendations';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';
import { playlistKeys } from '@/queryKeys';

jest.mock('@/api/internal/playlist', () => ({
  getAllPlaylists: jest.fn(),
  getPlaylistDetail: jest.fn(),
}));

const { getAllPlaylists, getPlaylistDetail } = jest.requireMock('@/api/internal/playlist') as {
  getAllPlaylists: jest.Mock;
  getPlaylistDetail: jest.Mock;
};

describe('usePlaylistRecommendations — 플레이리스트 추천 위젯 특성화·계약 테스트 (#139)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('enabled: true로 마운트되면 getAllPlaylists를 1회 호출하고 결과를 briefs에 반영한다', async () => {
    getAllPlaylists.mockResolvedValue([{ id: 'p1', title: 'p1', tracksCount: 1, firstAlbumCoverUrl: '' }]);

    const { result } = renderHook(() => usePlaylistRecommendations({ enabled: true }), { wrapper: createQueryClientWrapper() });

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(getAllPlaylists).toHaveBeenCalledTimes(1);
    expect(result.current.briefs).toEqual([{ id: 'p1', title: 'p1', tracksCount: 1, firstAlbumCoverUrl: '' }]);
    expect(result.current.errorMessage).toBeNull();
  });

  it('[#224] 목록을 받아 오지 못하면 목업으로 대체하지 않고 오류 상태와 문구를 준다', async () => {
    getAllPlaylists.mockRejectedValue(new Error('network error'));

    const { result } = renderHook(() => usePlaylistRecommendations({ enabled: true }), { wrapper: createQueryClientWrapper() });

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.briefs).toEqual([]);
    expect(result.current.errorMessage).toBe('플레이리스트를 불러오지 못했습니다.');
  });

  it('오류 상태에서 다시 시도해 성공하면 목록을 보여 주고 오류 문구를 지운다', async () => {
    getAllPlaylists.mockRejectedValueOnce(new Error('network error'));
    const { result } = renderHook(() => usePlaylistRecommendations({ enabled: true }), { wrapper: createQueryClientWrapper() });
    await waitFor(() => expect(result.current.status).toBe('error'));

    getAllPlaylists.mockResolvedValue([{ id: 'p1', title: 'p1', tracksCount: 1, firstAlbumCoverUrl: '' }]);
    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.status).toBe('success');
    expect(result.current.briefs).toHaveLength(1);
    expect(result.current.errorMessage).toBeNull();
  });

  it('이미 보여 주던 목록이 있으면, 다시 받기가 실패해도 오류로 바꾸지 않고 그 목록을 보여 준다', async () => {
    const queryClient = createTestQueryClient();
    getAllPlaylists.mockResolvedValueOnce([{ id: 'p1', title: 'p1', tracksCount: 1, firstAlbumCoverUrl: '' }]);
    const { result } = renderHook(() => usePlaylistRecommendations({ enabled: true }), {
      wrapper: createQueryClientWrapper(queryClient),
    });
    await waitFor(() => expect(result.current.status).toBe('success'));

    getAllPlaylists.mockRejectedValue(new Error('network error'));
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey: playlistKeys.mine() });
    });

    expect(getAllPlaylists).toHaveBeenCalledTimes(2);
    // 실패가 캐시에 기록되고 화면이 다시 그려진 뒤에 확인한다
    expect(queryClient.getQueryState(playlistKeys.mine())?.status).toBe('error');
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(result.current.status).toBe('success');
    expect(result.current.briefs).toHaveLength(1);
    expect(result.current.errorMessage).toBeNull();
  });

  it('[이슈 1 재현 테스트 통과 전환 — #139] 다른 화면(ArchiveView 등)이 플레이리스트 캐시를 무효화하면 자동으로 재조회된다', async () => {
    const queryClient = createTestQueryClient();
    getAllPlaylists.mockResolvedValue([]);

    const { result } = renderHook(() => usePlaylistRecommendations({ enabled: true }), {
      wrapper: createQueryClientWrapper(queryClient),
    });
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(getAllPlaylists).toHaveBeenCalledTimes(1);

    getAllPlaylists.mockResolvedValue([{ id: 'p2', title: 'p2', tracksCount: 2, firstAlbumCoverUrl: '' }]);

    // ArchiveView/ArchiveViewHeader/PlaylistDetailModal이 변경 후 실제로 호출하는 것과 동일한 무효화 신호
    await queryClient.invalidateQueries({ queryKey: playlistKeys.mine() });

    await waitFor(() => expect(getAllPlaylists).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.briefs).toEqual([{ id: 'p2', title: 'p2', tracksCount: 2, firstAlbumCoverUrl: '' }]));
  });
});

describe('usePlaylistRecommendations.selectPlaylist — 특성화 테스트 (playlist-detail-caching #187, 기존 미테스트 경로)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getAllPlaylists.mockResolvedValue([]);
  });

  it('성공 시 id/title/musics만 골라 반환하고, 조회 중에는 selectedPlaylistId가 채워졌다가 끝나면 비워진다', async () => {
    let resolveDetail: (value: unknown) => void = () => {};
    getPlaylistDetail.mockReturnValue(
      new Promise((resolve) => {
        resolveDetail = resolve;
      }),
    );

    const { result } = renderHook(() => usePlaylistRecommendations({ enabled: true }), { wrapper: createQueryClientWrapper() });
    await waitFor(() => expect(result.current.status).toBe('success'));

    let pending!: Promise<unknown>;
    act(() => {
      pending = result.current.selectPlaylist('pl-1');
    });
    await waitFor(() => expect(result.current.selectedPlaylistId).toBe('pl-1'));

    await act(async () => {
      resolveDetail({ id: 'pl-1', title: '제목', musics: [], extraField: 'should-be-dropped' });
      await pending;
    });

    await waitFor(() => expect(result.current.selectedPlaylistId).toBeNull());
    await expect(pending).resolves.toEqual({ id: 'pl-1', title: '제목', musics: [] });
    expect(getPlaylistDetail).toHaveBeenCalledWith('pl-1');
  });

  it('[#224] 상세를 받아 오지 못하면 목업으로 대체하지 않고 null을 돌려주며 오류 문구를 준다(목록은 그대로 둔다)', async () => {
    getPlaylistDetail.mockRejectedValue(new Error('network error'));

    const { result } = renderHook(() => usePlaylistRecommendations({ enabled: true }), { wrapper: createQueryClientWrapper() });
    await waitFor(() => expect(result.current.status).toBe('success'));

    let detail: unknown;
    await act(async () => {
      detail = await result.current.selectPlaylist('p1');
    });

    expect(detail).toBeNull();
    expect(result.current.errorMessage).toBe('플레이리스트 상세를 불러오지 못했습니다.');
    expect(result.current.status).toBe('success');
    expect(result.current.selectedPlaylistId).toBeNull();
  });

  it('상세 조회가 실패한 뒤 다른 플레이리스트를 골라 성공하면 오류 문구를 지운다', async () => {
    getPlaylistDetail.mockRejectedValueOnce(new Error('network error'));
    const { result } = renderHook(() => usePlaylistRecommendations({ enabled: true }), { wrapper: createQueryClientWrapper() });
    await waitFor(() => expect(result.current.status).toBe('success'));
    await act(async () => {
      await result.current.selectPlaylist('p1');
    });
    expect(result.current.errorMessage).toBe('플레이리스트 상세를 불러오지 못했습니다.');

    getPlaylistDetail.mockResolvedValue({ id: 'p2', title: '제목', musics: [] });
    await act(async () => {
      await result.current.selectPlaylist('p2');
    });

    expect(result.current.errorMessage).toBeNull();
  });

  it('refetch를 호출하면 detailErrorMessage가 초기화된다', async () => {
    getPlaylistDetail.mockRejectedValue(new Error('network error'));
    const { result } = renderHook(() => usePlaylistRecommendations({ enabled: true }), { wrapper: createQueryClientWrapper() });
    await waitFor(() => expect(result.current.status).toBe('success'));

    await act(async () => {
      await result.current.selectPlaylist('unknown-id');
    });
    expect(result.current.errorMessage).toBe('플레이리스트 상세를 불러오지 못했습니다.');

    getAllPlaylists.mockResolvedValue([]);
    await act(async () => {
      await result.current.refetch();
    });
    expect(result.current.errorMessage).toBeNull();
  });
});

describe('usePlaylistRecommendations.selectPlaylist — playlistDetail 캐시 공유 계약 (playlist-detail-caching #194)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getAllPlaylists.mockResolvedValue([]);
  });

  it('성공하면 playlistKeys.detail 캐시를 채운다 — PlaylistDetailModal과 같은 캐시를 공유', async () => {
    const detail = { id: 'pl-1', title: '제목', musics: [] };
    getPlaylistDetail.mockResolvedValue(detail);
    const queryClient = createTestQueryClient();

    const { result } = renderHook(() => usePlaylistRecommendations({ enabled: true }), { wrapper: createQueryClientWrapper(queryClient) });
    await waitFor(() => expect(result.current.status).toBe('success'));

    await act(async () => {
      await result.current.selectPlaylist('pl-1');
    });

    expect(queryClient.getQueryData(playlistKeys.detail('pl-1'))).toEqual(detail);
  });

  it('이미 캐시에 있는 playlistId를 다시 선택하면(staleTime 내) getPlaylistDetail을 재호출하지 않는다', async () => {
    const detail = { id: 'pl-1', title: '캐시된 제목', musics: [] };
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(playlistKeys.detail('pl-1'), detail);

    const { result } = renderHook(() => usePlaylistRecommendations({ enabled: true }), { wrapper: createQueryClientWrapper(queryClient) });
    await waitFor(() => expect(result.current.status).toBe('success'));

    let returned: unknown;
    await act(async () => {
      returned = await result.current.selectPlaylist('pl-1');
    });

    expect(returned).toEqual(detail);
    expect(getPlaylistDetail).not.toHaveBeenCalled();
  });
});
