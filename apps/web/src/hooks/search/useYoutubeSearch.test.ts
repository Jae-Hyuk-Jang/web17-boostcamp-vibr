import { act, renderHook, waitFor } from '@testing-library/react';
import type { YoutubeVideoResult } from '@/services/api/youtube/searchVideos';

import useYoutubeSearch from './useYoutubeSearch';
import { createQueryClient } from '@/services/cache/queryClient';
import { createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

jest.mock('@/services/api/youtube/searchVideos', () => ({
  searchYoutubeVideos: jest.fn(),
}));

const { searchYoutubeVideos } = jest.requireMock('@/services/api/youtube/searchVideos') as { searchYoutubeVideos: jest.Mock };

const thumbnail = { url: 'https://example.com/hq.jpg', width: 480, height: 360 };
const video = (videoId: string, title = `Video ${videoId}`) =>
  ({
    id: { kind: 'youtube#video', videoId },
    snippet: { title, channelTitle: 'Channel', thumbnails: { default: thumbnail, medium: thumbnail, high: thumbnail } },
  }) as YoutubeVideoResult;

describe('useYoutubeSearch', () => {
  beforeEach(() => searchYoutubeVideos.mockReset());
  afterEach(() => jest.useRealTimers());

  it('검색어로 받은 영상을 곡으로 바꿔 보여 준다', async () => {
    searchYoutubeVideos.mockResolvedValue([video('v1', 'Tom &amp; Jerry'), video('v2')]);

    const { result } = renderHook(() => useYoutubeSearch({ query: ' piano ', debounceMs: 0 }), { wrapper: createQueryClientWrapper() });

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.results.map((m) => [m.trackUri, m.title])).toEqual([
      ['v1', 'Tom & Jerry'],
      ['v2', 'Video v2'],
    ]);
    expect(searchYoutubeVideos).toHaveBeenCalledWith(expect.objectContaining({ keyword: 'piano', signal: expect.any(AbortSignal) }));
  });

  it('최소 글자 수보다 짧으면 검색하지 않는다', async () => {
    const { result } = renderHook(() => useYoutubeSearch({ query: 'p', debounceMs: 0 }), { wrapper: createQueryClientWrapper() });

    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(searchYoutubeVideos).not.toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
  });

  it('결과가 없으면 비어 있다고 알린다', async () => {
    searchYoutubeVideos.mockResolvedValue([]);

    const { result } = renderHook(() => useYoutubeSearch({ query: 'piano', debounceMs: 0 }), { wrapper: createQueryClientWrapper() });

    await waitFor(() => expect(result.current.status).toBe('empty'));
  });

  it('받지 못하면 요청 함수의 문구로 알리고, 다시 보내지 않는다', async () => {
    searchYoutubeVideos.mockRejectedValue(new Error('요청이 너무 많습니다. 잠시 후 다시 시도해주세요.'));
    // 테스트용 클라이언트는 다시 시도를 끄므로, 앱의 기본값(3번 다시 시도)을 쓰는 클라이언트로 확인한다
    const queryClient = createQueryClient();

    const { result } = renderHook(() => useYoutubeSearch({ query: 'piano', debounceMs: 0 }), { wrapper: createQueryClientWrapper(queryClient) });

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.errorMessage).toBe('요청이 너무 많습니다. 잠시 후 다시 시도해주세요.');
    expect(searchYoutubeVideos).toHaveBeenCalledTimes(1);
  });

  it('검색 드로어를 닫고 한참 뒤에 열어도 같은 검색어는 받아 둔 결과를 쓴다(하루 할당량을 아낀다)', async () => {
    jest.useFakeTimers();
    searchYoutubeVideos.mockResolvedValue([video('v1')]);
    // 앱의 클라이언트로 확인한다. 테스트용 클라이언트는 받아 둔 결과를 지우지 않아(gcTime: Infinity) 확인이 되지 않는다
    const queryClient = createQueryClient();
    const wrapper = createQueryClientWrapper(queryClient);

    const first = renderHook(() => useYoutubeSearch({ query: 'piano', debounceMs: 0 }), { wrapper });
    await waitFor(() => expect(first.result.current.status).toBe('success'));
    first.unmount();
    // 10분 뒤. 받은 결과가 오래됐다고 보거나(staleTime) 캐시에서 지우면(gcTime) 다시 받는다
    act(() => jest.advanceTimersByTime(10 * 60 * 1000));

    const second = renderHook(() => useYoutubeSearch({ query: 'piano', debounceMs: 0 }), { wrapper });
    expect(second.result.current.status).toBe('success');
    await act(async () => {
      await jest.advanceTimersByTimeAsync(100);
    });
    expect(searchYoutubeVideos).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
