import { renderHook } from '@testing-library/react';
import { act } from 'react';

import { usePlayerStore } from '@/stores/usePlayerStore';
import { useVolumePersistence } from './useVolumePersistence';

const KEY = 'vibr:volume';
const DEFAULT_VOLUME = 0.5;

const volume = () => usePlayerStore.getState().volume;
const setVolume = (v: number) => act(() => usePlayerStore.getState().setVolume(v));

describe('useVolumePersistence', () => {
  beforeEach(() => {
    localStorage.clear();
    usePlayerStore.setState({ volume: DEFAULT_VOLUME });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('저장된 볼륨을 마운트한 뒤에 복원한다', () => {
    localStorage.setItem(KEY, '0.2');

    renderHook(() => useVolumePersistence());

    expect(volume()).toBe(0.2);
  });

  it.each([['abc'], ['1.5'], ['-0.1'], [''], ['  ']])('저장된 값이 0~1 사이의 숫자가 아니면(%p) 기본값을 둔다', (saved) => {
    localStorage.setItem(KEY, saved);

    renderHook(() => useVolumePersistence());

    expect(volume()).toBe(DEFAULT_VOLUME);
  });

  it('저장된 값이 없으면 기본값을 두고, 아무것도 저장하지 않는다', () => {
    renderHook(() => useVolumePersistence());

    expect(volume()).toBe(DEFAULT_VOLUME);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('볼륨을 바꾸면 저장한다', () => {
    renderHook(() => useVolumePersistence());

    setVolume(0.8);

    expect(localStorage.getItem(KEY)).toBe('0.8');
  });

  it('음소거(0)도 그대로 저장하고 복원한다', () => {
    const first = renderHook(() => useVolumePersistence());
    setVolume(0);
    first.unmount();
    usePlayerStore.setState({ volume: DEFAULT_VOLUME });

    renderHook(() => useVolumePersistence());

    expect(volume()).toBe(0);
  });

  it('같은 값으로 다시 정해지면 저장하지 않는다', () => {
    renderHook(() => useVolumePersistence());
    const setItem = jest.spyOn(Storage.prototype, 'setItem');

    setVolume(DEFAULT_VOLUME);

    expect(setItem).not.toHaveBeenCalled();
  });

  it('화면에서 사라지면 더 이상 저장하지 않는다', () => {
    const { unmount } = renderHook(() => useVolumePersistence());

    unmount();
    setVolume(0.9);

    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('저장소를 쓸 수 없어도 볼륨은 바뀐다', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });

    renderHook(() => useVolumePersistence());
    setVolume(0.3);

    expect(volume()).toBe(0.3);
  });
});
