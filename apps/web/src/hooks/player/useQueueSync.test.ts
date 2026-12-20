import { act, renderHook } from '@testing-library/react';
import type { MusicResponseDto as Music } from '@repo/dto';

import { useQueueSync } from './useQueueSync';
import { usePlayerStore } from '@/stores/usePlayerStore';
import { getNowPlaylist, updateNowPlaylist } from '@/services/api/internal/nowPlaylist';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

jest.mock('@/services/api/internal/nowPlaylist', () => ({
  getNowPlaylist: jest.fn(),
  updateNowPlaylist: jest.fn(),
}));

const load = getNowPlaylist as jest.Mock;
const save = updateNowPlaylist as jest.Mock;

const music = (id: string): Music => ({
  id,
  trackUri: `uri-${id}`,
  provider: 'ITUNES' as Music['provider'],
  albumCoverUrl: 'https://example.com/a.jpg',
  title: id,
  artistName: 'artist',
  durationMs: 200000,
});

/** 큐를 저장하기 전에 변경을 모으는 시간(useQueueSync의 QUEUE_SYNC_DEBOUNCE_MS) */
const DEBOUNCE_MS = 1500;

/**
 * 가짜 시계를 ms만큼 돌린다. 그 사이 React가 다시 그리는 일은 act가 끝날 때 한 번에 처리되므로,
 * 다시 그린 뒤에 일어나는 일(디바운스 뒤 저장, 저장 뒤 재시도)은 단계마다 나눠서 돌린다.
 */
const advance = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

/** 응답을 붙잡아 두는 요청. resolve()로 끝낸다 */
const held = <T = void>() => {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

const queueIds = () => usePlayerStore.getState().queue.map((m) => m.id);
const savedIds = () => save.mock.calls.map(([queue]: [Music[]]) => queue.map((m) => m.id).join('+'));
const addToQueue = (id: string) => act(() => usePlayerStore.getState().addToQueue(music(id)));

const renderQueueSync = () => renderHook(() => useQueueSync({ enabled: true }), { wrapper: createQueryClientWrapper(createTestQueryClient()) });

describe('useQueueSync', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    usePlayerStore.setState({ queue: [], currentMusic: null, isPlaying: false });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('처음 채우기', () => {
    it('저장된 큐로 채우고, 받은 큐를 그대로 다시 저장하지는 않는다', async () => {
      load.mockResolvedValue([music('s1'), music('s2')]);
      renderQueueSync();

      await advance(0);
      expect(queueIds()).toEqual(['s1', 's2']);

      await advance(DEBOUNCE_MS * 2);
      expect(save).not.toHaveBeenCalled();
    });

    it('받기 전에 넣은 곡은 버리지 않고 저장된 큐 뒤에 붙인 뒤, 합친 큐를 저장한다', async () => {
      const request = held<Music[]>();
      load.mockReturnValue(request.promise);
      renderQueueSync();

      addToQueue('local');
      await act(async () => request.resolve([music('s1'), music('s2')]));
      await advance(0);

      expect(queueIds()).toEqual(['s1', 's2', 'local']);
      await advance(DEBOUNCE_MS);
      expect(savedIds()).toEqual(['s1+s2+local']);
    });

    it('저장된 큐를 받기 전에는 저장하지 않는다(받기 전에 저장하면 저장된 큐를 지운다)', async () => {
      load.mockReturnValue(new Promise(() => undefined));
      renderQueueSync();

      addToQueue('local');
      await advance(DEBOUNCE_MS * 3);

      expect(save).not.toHaveBeenCalled();
      expect(queueIds()).toEqual(['local']);
    });
  });

  describe('받기가 실패했을 때', () => {
    it('간격을 늘려 가며 세 번 더 시도한다', async () => {
      load.mockRejectedValue(new Error('network error'));
      renderQueueSync();

      await advance(0);
      expect(load).toHaveBeenCalledTimes(1);
      await advance(1000);
      expect(load).toHaveBeenCalledTimes(2);
      await advance(2000);
      expect(load).toHaveBeenCalledTimes(3);
      await advance(4000);
      expect(load).toHaveBeenCalledTimes(4);
      await advance(8000);
      expect(load).toHaveBeenCalledTimes(4);
    });

    it('그래도 실패하면 30초마다 다시 받아 보고, 받으면 그동안 넣은 곡을 붙여 저장한다(세션 내내 멈추지 않는다)', async () => {
      load.mockRejectedValue(new Error('network error'));
      renderQueueSync();
      await advance(0);
      await advance(7000);
      expect(load).toHaveBeenCalledTimes(4);

      addToQueue('local');
      await advance(DEBOUNCE_MS);
      expect(save).not.toHaveBeenCalled();

      load.mockResolvedValue([music('s1')]);
      await advance(30000);

      expect(load).toHaveBeenCalledTimes(5);
      expect(queueIds()).toEqual(['s1', 'local']);
      await advance(DEBOUNCE_MS);
      expect(savedIds()).toEqual(['s1+local']);
    });
  });

  describe('저장', () => {
    it('큐가 바뀌면 변경을 모았다가 한 번 저장한다', async () => {
      load.mockResolvedValue([]);
      save.mockResolvedValue(undefined);
      renderQueueSync();
      await advance(0);

      addToQueue('a');
      await advance(500);
      addToQueue('b');
      await advance(DEBOUNCE_MS - 1);
      expect(save).not.toHaveBeenCalled();

      await advance(1);
      expect(savedIds()).toEqual(['a+b']);
    });

    it('앞 저장이 끝나기 전에는 다음 저장을 보내지 않아, 늦게 끝난 옛 큐가 서버 값을 정하지 않는다', async () => {
      load.mockResolvedValue([]);
      const first = held();
      save.mockReturnValueOnce(first.promise).mockResolvedValue(undefined);
      renderQueueSync();
      await advance(0);

      addToQueue('a');
      await advance(DEBOUNCE_MS);
      expect(savedIds()).toEqual(['a']);

      addToQueue('b');
      await advance(DEBOUNCE_MS);
      expect(savedIds()).toEqual(['a']);

      await act(async () => first.resolve());
      await advance(0);
      expect(savedIds()).toEqual(['a', 'a+b']);
    });

    it('저장이 실패하면 간격을 늘려 두 번 더 시도하고, 다음 변경에서는 다시 저장한다', async () => {
      load.mockResolvedValue([]);
      save.mockRejectedValue(new Error('network error'));
      renderQueueSync();
      await advance(0);

      addToQueue('a');
      await advance(DEBOUNCE_MS);
      expect(save).toHaveBeenCalledTimes(1);
      await advance(1000);
      expect(save).toHaveBeenCalledTimes(2);
      await advance(2000);
      expect(save).toHaveBeenCalledTimes(3);
      await advance(10000);
      expect(save).toHaveBeenCalledTimes(3);

      addToQueue('b');
      await advance(DEBOUNCE_MS);
      expect(save).toHaveBeenCalledTimes(4);
      expect(savedIds()[3]).toBe('a+b');
    });

    it('저장이 끝내 실패한 큐는, 같은 곡들로 다시 바뀌어도 저장한다(서버에 무엇이 있는지 모르므로)', async () => {
      load.mockResolvedValue([]);
      save.mockRejectedValueOnce(new Error('1')).mockRejectedValueOnce(new Error('2')).mockRejectedValueOnce(new Error('3'));
      save.mockResolvedValue(undefined);
      renderQueueSync();
      await advance(0);

      addToQueue('a');
      await advance(DEBOUNCE_MS);
      await advance(1000);
      await advance(2000);
      expect(save).toHaveBeenCalledTimes(3);

      act(() => usePlayerStore.setState({ queue: [music('a')] }));
      await advance(DEBOUNCE_MS);

      expect(savedIds()).toEqual(['a', 'a', 'a', 'a']);
    });

    it('저장이 실패해도 플레이어의 큐는 그대로 바뀐다', async () => {
      load.mockResolvedValue([]);
      save.mockRejectedValue(new Error('network error'));
      renderQueueSync();
      await advance(0);

      addToQueue('a');
      await advance(DEBOUNCE_MS);
      await advance(3000);
      addToQueue('b');

      expect(queueIds()).toEqual(['a', 'b']);
    });
  });

  it('꺼져 있으면(비로그인) 받지도 저장하지도 않는다', async () => {
    renderHook(() => useQueueSync({ enabled: false }), { wrapper: createQueryClientWrapper(createTestQueryClient()) });

    addToQueue('a');
    await advance(DEBOUNCE_MS * 2);

    expect(load).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });
});
