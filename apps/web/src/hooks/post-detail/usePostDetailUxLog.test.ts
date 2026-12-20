import { act, renderHook } from '@testing-library/react';

import usePostDetailUxLog from './usePostDetailUxLog';

jest.mock('@/services/api/internal/log', () => ({ ...jest.requireActual('@/services/api/internal/log'), enqueueLog: jest.fn() }));

const { enqueueLog } = jest.requireMock('@/services/api/internal/log') as { enqueueLog: jest.Mock };

type Options = Parameters<typeof usePostDetailUxLog>[0];

const baseOptions: Options = {
  postId: 'post-1',
  userId: 'user-1',
  isPlaying: false,
  currentMusicId: null,
  postMusicIds: ['music-1'],
};

const renderUxLog = (options: Partial<Options> = {}) =>
  renderHook((props: Options) => usePostDetailUxLog(props), { initialProps: { ...baseOptions, ...options } });

const sentEvents = () => enqueueLog.mock.calls.map(([event]) => event);

describe('usePostDetailUxLog', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    enqueueLog.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('화면에서 사라질 때 그 게시글의 기록을 한 번 보낸다', () => {
    const { unmount } = renderUxLog();
    act(() => jest.advanceTimersByTime(3000));

    unmount();

    expect(sentEvents()).toHaveLength(1);
    expect(sentEvents()[0]).toMatchObject({ targetPostId: 'post-1', meta: { dwellMs: 3000, playedMusicCount: 0 } });
  });

  it('로그인하지 않았으면 보내지 않는다', () => {
    const { unmount } = renderUxLog({ userId: null });

    unmount();

    expect(enqueueLog).not.toHaveBeenCalled();
  });

  it('연 뒤에 로그인 정보가 도착해도 사라질 때 보낸다', () => {
    const { rerender, unmount } = renderUxLog({ userId: null });

    rerender({ ...baseOptions, userId: 'user-1' });
    unmount();

    expect(sentEvents()).toHaveLength(1);
  });

  it('재생한 곡은 같은 곡을 여러 번 재생해도 한 번으로 센다', () => {
    const { result, unmount } = renderUxLog();

    act(() => {
      result.current.recordPlayedMusic('music-1');
      result.current.recordPlayedMusic('music-2');
      result.current.recordPlayedMusic('music-1');
    });
    unmount();

    expect(sentEvents()[0].meta.playedMusicCount).toBe(2);
  });

  it('게시글이 바뀌면 앞 게시글의 기록을 보내고 새로 센다', () => {
    const { result, rerender, unmount } = renderUxLog();
    act(() => result.current.recordPlayedMusic('music-1'));

    rerender({ ...baseOptions, postId: 'post-2' });
    unmount();

    expect(sentEvents()).toEqual([
      expect.objectContaining({ targetPostId: 'post-1', meta: expect.objectContaining({ playedMusicCount: 1 }) }),
      expect.objectContaining({ targetPostId: 'post-2', meta: expect.objectContaining({ playedMusicCount: 0 }) }),
    ]);
  });

  it('이 게시글의 곡을 재생한 시간만 센다', () => {
    const { rerender, unmount } = renderUxLog({ isPlaying: true, currentMusicId: 'music-1' });
    act(() => jest.advanceTimersByTime(2000));
    rerender({ ...baseOptions, isPlaying: true, currentMusicId: 'other-music' });
    act(() => jest.advanceTimersByTime(2000));

    unmount();

    expect(sentEvents()[0].meta.listenMsByMusic).toEqual({ 'music-1': 2000 });
  });

  it('일시정지한 동안은 세지 않는다', () => {
    const { unmount } = renderUxLog({ isPlaying: false, currentMusicId: 'music-1' });
    act(() => jest.advanceTimersByTime(3000));

    unmount();

    expect(sentEvents()[0].meta.listenMsByMusic).toEqual({});
  });
});
