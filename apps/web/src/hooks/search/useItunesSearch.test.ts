import { act, renderHook, waitFor } from '@testing-library/react';
import type { ItunesSongResult } from '@/api/itunes/searchSongs';

import useItunesSearch from './useItunesSearch';
import { createQueryClient } from '@/queryClient';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';

jest.mock('@/api/itunes/searchSongs', () => ({
  searchItunesSongs: jest.fn(),
}));

const { searchItunesSongs } = jest.requireMock('@/api/itunes/searchSongs') as { searchItunesSongs: jest.Mock };

const song = (trackId: number, previewUrl?: string): ItunesSongResult => ({
  trackId,
  trackName: `Song ${trackId}`,
  artistName: 'Artist',
  artworkUrl100: 'https://example.com/100x100bb.jpg',
  previewUrl,
  trackTimeMillis: 200000,
});

describe('useItunesSearch', () => {
  beforeEach(() => searchItunesSongs.mockReset());
  afterEach(() => jest.useRealTimers());

  it('검색어로 받은 곡 가운데 미리듣기가 있는 곡만 보여 준다', async () => {
    searchItunesSongs.mockResolvedValue({ resultCount: 2, results: [song(1, 'https://example.com/1.m4a'), song(2)] });

    const { result } = renderHook(() => useItunesSearch({ query: ' piano ', debounceMs: 0 }), { wrapper: createQueryClientWrapper() });

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.results.map((m) => m.id)).toEqual(['1']);
    expect(searchItunesSongs).toHaveBeenCalledWith(expect.objectContaining({ keyword: 'piano', signal: expect.any(AbortSignal) }));
  });

  it('최소 글자 수보다 짧으면 검색하지 않는다', async () => {
    const { result } = renderHook(() => useItunesSearch({ query: 'p', debounceMs: 0 }), { wrapper: createQueryClientWrapper() });

    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(searchItunesSongs).not.toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
  });

  it('재생할 수 있는 곡이 없으면 비어 있다고 알린다', async () => {
    searchItunesSongs.mockResolvedValue({ resultCount: 1, results: [song(2)] });

    const { result } = renderHook(() => useItunesSearch({ query: 'piano', debounceMs: 0 }), { wrapper: createQueryClientWrapper() });

    await waitFor(() => expect(result.current.status).toBe('empty'));
  });

  it('받지 못하면 요청 함수의 문구로 알리고, 다시 보내지 않는다', async () => {
    searchItunesSongs.mockRejectedValue(new Error('요청이 너무 많습니다. 잠시 후 다시 시도해주세요.'));
    // 테스트용 클라이언트는 다시 시도를 끄므로, 앱의 기본값(3번 다시 시도)을 쓰는 클라이언트로 확인한다
    const queryClient = createQueryClient();

    const { result } = renderHook(() => useItunesSearch({ query: 'piano', debounceMs: 0 }), { wrapper: createQueryClientWrapper(queryClient) });

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.errorMessage).toBe('요청이 너무 많습니다. 잠시 후 다시 시도해주세요.');
    expect(searchItunesSongs).toHaveBeenCalledTimes(1);
  });

  it('실패한 검색어는 다시 입력하면 다시 받는다', async () => {
    searchItunesSongs.mockRejectedValueOnce(new Error('서버 오류가 발생했습니다.'));
    searchItunesSongs.mockResolvedValue({ resultCount: 1, results: [song(1, 'https://example.com/1.m4a')] });

    const { result, rerender } = renderHook(({ query }) => useItunesSearch({ query, debounceMs: 0 }), {
      wrapper: createQueryClientWrapper(),
      initialProps: { query: 'piano' },
    });
    await waitFor(() => expect(result.current.status).toBe('error'));

    // 입력을 기다린 뒤(디바운스) 다른 검색어가 된 다음에 되돌린다
    rerender({ query: 'p' });
    await waitFor(() => expect(result.current.status).toBe('idle'));
    rerender({ query: 'piano' });

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(searchItunesSongs).toHaveBeenCalledTimes(2);
  });

  it('같은 검색어를 한참 뒤에 다시 검색해도 받아 둔 결과를 쓴다', async () => {
    jest.useFakeTimers();
    searchItunesSongs.mockResolvedValue({ resultCount: 1, results: [song(1, 'https://example.com/1.m4a')] });
    const queryClient = createTestQueryClient();
    const wrapper = createQueryClientWrapper(queryClient);

    const first = renderHook(() => useItunesSearch({ query: 'piano', debounceMs: 0 }), { wrapper });
    await waitFor(() => expect(first.result.current.status).toBe('success'));
    first.unmount();
    // 10분 뒤. 받은 결과가 오래됐다고 보거나(staleTime) 캐시에서 지우면(gcTime) 다시 받는다
    act(() => jest.advanceTimersByTime(10 * 60 * 1000));

    const second = renderHook(() => useItunesSearch({ query: 'piano', debounceMs: 0 }), { wrapper });
    expect(second.result.current.status).toBe('success');
    await act(async () => {
      await jest.advanceTimersByTimeAsync(100);
    });
    expect(searchItunesSongs).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
