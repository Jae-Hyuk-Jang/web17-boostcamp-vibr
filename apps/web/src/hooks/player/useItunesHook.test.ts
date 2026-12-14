import { renderHook } from '@testing-library/react';
import { act, createElement, Fragment, useLayoutEffect, type ReactNode } from 'react';

import { usePlayerStore } from '@/stores/usePlayerStore';
import { useItunesHook } from './useItunesHook';

describe('useItunesHook — 볼륨', () => {
  let audios: HTMLAudioElement[];

  beforeEach(() => {
    audios = [];
    jest.spyOn(window, 'Audio').mockImplementation(() => {
      const audio = document.createElement('audio');
      audio.pause = jest.fn();
      audios.push(audio);
      return audio;
    });
    usePlayerStore.setState({ volume: 0.5, currentMusic: null, isPlaying: false, queue: [] });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('오디오를 만드는 순간의 볼륨을 쓰고, 스토어의 볼륨을 다시 쓰지 않는다(그 사이 복원한 볼륨을 덮지 않는다)', () => {
    // 첫 렌더와 오디오를 만드는 effect 사이에 볼륨이 바뀌는 경우(저장된 볼륨 복원)를 흉내 낸다
    function RestoreBeforeEffects({ children }: { children: ReactNode }) {
      useLayoutEffect(() => {
        usePlayerStore.getState().setVolume(0.2);
      }, []);
      return createElement(Fragment, null, children);
    }

    renderHook(() => useItunesHook(), { wrapper: RestoreBeforeEffects });

    expect(audios).toHaveLength(1);
    expect(audios[0]?.volume).toBe(0.2);
    expect(usePlayerStore.getState().volume).toBe(0.2);
  });

  it('볼륨을 바꾸면 오디오 볼륨도 따라간다', () => {
    renderHook(() => useItunesHook());

    act(() => usePlayerStore.getState().setVolume(0.7));

    expect(audios[0]?.volume).toBe(0.7);
  });
});
