import type { MusicResponseDto as Music } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';
import { usePlayerStore } from './usePlayerStore';

const music = (id: string): Music => ({
  id,
  title: `곡 ${id}`,
  artistName: '가수',
  albumCoverUrl: 'cover',
  trackUri: `uri-${id}`,
  provider: MusicProvider.ITUNES,
  durationMs: 1000,
});

const initialState = usePlayerStore.getState();
const queueIds = () => usePlayerStore.getState().queue.map((m) => m.id);

describe('usePlayerStore.playAll — 전체 재생', () => {
  beforeEach(() => {
    usePlayerStore.setState(initialState, true);
  });

  it('곡 목록을 큐 뒤에 붙이고 첫 곡을 재생한다', () => {
    usePlayerStore.setState({ queue: [music('x')] });

    usePlayerStore.getState().playAll([music('a'), music('b')]);

    const { currentMusic, isPlaying } = usePlayerStore.getState();
    expect(queueIds()).toEqual(['x', 'a', 'b']);
    expect(currentMusic?.id).toBe('a');
    expect(isPlaying).toBe(true);
  });

  it('이미 큐에 있던 곡은 뒤로 옮긴다', () => {
    usePlayerStore.setState({ queue: [music('a'), music('x')] });

    usePlayerStore.getState().playAll([music('a'), music('b')]);

    expect(queueIds()).toEqual(['x', 'a', 'b']);
  });

  it('곡이 없으면 아무것도 하지 않는다', () => {
    usePlayerStore.setState({ queue: [music('x')], currentMusic: music('x'), isPlaying: false });

    usePlayerStore.getState().playAll([]);

    const { currentMusic, isPlaying } = usePlayerStore.getState();
    expect(queueIds()).toEqual(['x']);
    expect(currentMusic?.id).toBe('x');
    expect(isPlaying).toBe(false);
  });

  it('첫 곡이 이미 재생 중인 곡이면 재생/일시정지를 토글한다(selectMusic 규칙)', () => {
    usePlayerStore.setState({ queue: [music('a')], currentMusic: music('a'), isPlaying: true });

    usePlayerStore.getState().playAll([music('a'), music('b')]);

    expect(usePlayerStore.getState().isPlaying).toBe(false);
    expect(queueIds()).toEqual(['a', 'b']);
  });
});

describe('usePlayerStore — 큐 고치기', () => {
  beforeEach(() => {
    usePlayerStore.setState(initialState, true);
  });

  it('저장된 큐와 지금 큐를 합쳐 넣어도 같은 곡은 한 번만 둔다', () => {
    usePlayerStore.getState().initializeQueue([music('a'), music('b'), music('a'), music('c')]);

    expect(queueIds()).toEqual(['a', 'b', 'c']);
  });

  it('곡을 옮기고, 없는 자리로는 옮기지 않는다', () => {
    usePlayerStore.setState({ queue: [music('a'), music('b'), music('c')] });

    usePlayerStore.getState().moveTo(2, 0);
    expect(queueIds()).toEqual(['c', 'a', 'b']);

    usePlayerStore.getState().moveTo(0, -1);
    expect(queueIds()).toEqual(['c', 'a', 'b']);
  });
});

describe('usePlayerStore.setVolume — 볼륨', () => {
  beforeEach(() => {
    usePlayerStore.setState(initialState, true);
  });

  it('0~1 밖의 값은 끝으로 자른다', () => {
    usePlayerStore.getState().setVolume(1.5);
    expect(usePlayerStore.getState().volume).toBe(1);

    usePlayerStore.getState().setVolume(-0.2);
    expect(usePlayerStore.getState().volume).toBe(0);
  });

  it('숫자가 아니면 무시하고 지금 볼륨을 둔다(재생 엔진은 볼륨을 다시 검사하지 않는다)', () => {
    usePlayerStore.getState().setVolume(0.3);
    usePlayerStore.getState().setVolume(Number.NaN);
    usePlayerStore.getState().setVolume(Number.POSITIVE_INFINITY);

    expect(usePlayerStore.getState().volume).toBe(0.3);
  });
});
