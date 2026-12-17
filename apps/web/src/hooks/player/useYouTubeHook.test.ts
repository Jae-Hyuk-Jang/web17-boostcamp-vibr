import { act, renderHook } from '@testing-library/react';

import { useYouTubeHook } from './useYouTubeHook';
import { YOUTUBE_PLAYER_TICK_INTERVAL_MS } from '@/constants';

const mockPlayer = { getCurrentTime: jest.fn(() => 0), getDuration: jest.fn(() => 200), seekTo: jest.fn() };
const mockPlayerRef = { current: mockPlayer };
const mockTicking: { set: (isTicking: boolean) => void } = { set: () => undefined };

// 플레이어를 만들고 재생 상태를 알려 주는 것은 YouTube iframe API라, 재생 중인지 알리는 함수만 붙잡아 둔다
jest.mock('./useYouTubePlayer', () => ({
  useYouTubePlayer: ({ setIsTicking }: { setIsTicking: (isTicking: boolean) => void }) => {
    mockTicking.set = setIsTicking;
    return { containerRef: { current: null }, playerRef: mockPlayerRef, ready: true };
  },
}));
jest.mock('./useYouTubeSync', () => ({ useYouTubeSync: () => undefined }));

describe('useYouTubeHook — 재생 위치', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockPlayer.getCurrentTime.mockReturnValue(0);
  });

  afterEach(() => jest.useRealTimers());

  it('재생 중이면 정해진 간격마다 플레이어의 재생 위치를 읽어 온다', () => {
    const { result } = renderHook(() => useYouTubeHook());
    act(() => mockTicking.set(true));

    mockPlayer.getCurrentTime.mockReturnValue(12.3456);
    act(() => jest.advanceTimersByTime(YOUTUBE_PLAYER_TICK_INTERVAL_MS));
    expect(result.current.positionMs).toBe(12345);

    mockPlayer.getCurrentTime.mockReturnValue(13);
    act(() => jest.advanceTimersByTime(YOUTUBE_PLAYER_TICK_INTERVAL_MS));
    expect(result.current.positionMs).toBe(13000);
  });

  it('멈추면 더 읽지 않는다', () => {
    const { result } = renderHook(() => useYouTubeHook());
    act(() => mockTicking.set(true));
    mockPlayer.getCurrentTime.mockReturnValue(5);
    act(() => jest.advanceTimersByTime(YOUTUBE_PLAYER_TICK_INTERVAL_MS));

    act(() => mockTicking.set(false));
    mockPlayer.getCurrentTime.mockReturnValue(9);
    act(() => jest.advanceTimersByTime(YOUTUBE_PLAYER_TICK_INTERVAL_MS * 4));

    expect(result.current.positionMs).toBe(5000);
  });

  it('플레이어가 위치를 모르면(음수) 지금 위치를 둔다', () => {
    const { result } = renderHook(() => useYouTubeHook());
    act(() => mockTicking.set(true));
    mockPlayer.getCurrentTime.mockReturnValue(4);
    act(() => jest.advanceTimersByTime(YOUTUBE_PLAYER_TICK_INTERVAL_MS));

    mockPlayer.getCurrentTime.mockReturnValue(-1);
    act(() => jest.advanceTimersByTime(YOUTUBE_PLAYER_TICK_INTERVAL_MS));

    expect(result.current.positionMs).toBe(4000);
  });
});
