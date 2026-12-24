import { act, renderHook } from '@testing-library/react';
import type { MusicResponseDto as Music } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';

import { useGuestQueueSession } from './useGuestQueueSession';
import { usePlayerStore } from '@/stores';

const music = (id: string): Music => ({
  id,
  provider: MusicProvider.ITUNES,
  trackUri: `u-${id}`,
  albumCoverUrl: '',
  title: id,
  artistName: 'a',
  durationMs: 1,
});
const KEY = 'guest_queue_v1';
const saved = () => JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { queue: Music[]; currentMusic: Music | null; isPlaying: boolean } | null;

describe('useGuestQueueSession', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    sessionStorage.clear();
    usePlayerStore.setState({ queue: [], currentMusic: null, isPlaying: false });
  });

  afterEach(() => jest.useRealTimers());

  it('탭에 남긴 큐와 재생하던 곡을 일시정지 상태 그대로 되살린다', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ queue: [music('a'), music('b')], currentMusic: music('b'), isPlaying: false }));

    renderHook(() => useGuestQueueSession(true));

    const state = usePlayerStore.getState();
    expect(state.queue.map((m) => m.id)).toEqual(['a', 'b']);
    expect(state.currentMusic?.id).toBe('b');
    expect(state.isPlaying).toBe(false);
  });

  it('재생 중이던 상태도 되살린다', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ queue: [music('a')], currentMusic: music('a'), isPlaying: true }));

    renderHook(() => useGuestQueueSession(true));

    expect(usePlayerStore.getState().isPlaying).toBe(true);
  });

  it('바뀐 큐를 0.5초 모았다가 마지막 상태만 남긴다', () => {
    renderHook(() => useGuestQueueSession(true));

    act(() => usePlayerStore.getState().playMusic(music('a')));
    act(() => jest.advanceTimersByTime(300));
    act(() => usePlayerStore.getState().playMusic(music('b')));
    act(() => jest.advanceTimersByTime(300));
    expect(saved()).toBeNull();

    act(() => jest.advanceTimersByTime(200));
    expect(saved()).toMatchObject({ queue: [music('a'), music('b')], currentMusic: music('b'), isPlaying: true });
  });

  it('꺼져 있으면(로그인) 되살리지도 남기지도 않는다', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ queue: [music('a')], currentMusic: null, isPlaying: false }));

    renderHook(() => useGuestQueueSession(false));
    act(() => usePlayerStore.getState().playMusic(music('b')));
    act(() => jest.advanceTimersByTime(1000));

    expect(usePlayerStore.getState().queue.map((m) => m.id)).toEqual(['b']);
    expect(saved()?.queue.map((m) => m.id)).toEqual(['a']);
  });

  it('로그인해서 꺼지면 그 뒤의 변경은 남기지 않는다', () => {
    const { rerender } = renderHook(({ enabled }) => useGuestQueueSession(enabled), { initialProps: { enabled: true } });
    act(() => usePlayerStore.getState().playMusic(music('a')));
    act(() => jest.advanceTimersByTime(500));

    rerender({ enabled: false });
    act(() => usePlayerStore.getState().playMusic(music('b')));
    act(() => jest.advanceTimersByTime(1000));

    expect(saved()?.queue.map((m) => m.id)).toEqual(['a']);
  });

  it('깨진 값이 남아 있으면 무시한다', () => {
    sessionStorage.setItem(KEY, '{broken');

    renderHook(() => useGuestQueueSession(true));

    expect(usePlayerStore.getState().queue).toEqual([]);
  });
});
