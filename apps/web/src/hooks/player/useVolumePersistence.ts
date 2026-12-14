'use client';

import { useEffect } from 'react';
import { usePlayerStore } from '@/stores';

const VOLUME_STORAGE_KEY = 'vibr:volume';

/** 저장된 볼륨. 없거나 0~1 사이의 숫자가 아니면 null */
const readSavedVolume = (): number | null => {
  try {
    const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw === null || raw.trim() === '') return null;
    const volume = Number(raw);
    return Number.isFinite(volume) && volume >= 0 && volume <= 1 ? volume : null;
  } catch {
    return null;
  }
};

const saveVolume = (volume: number) => {
  try {
    localStorage.setItem(VOLUME_STORAGE_KEY, String(volume));
  } catch {
    // 저장소를 쓸 수 없으면(사생활 보호 모드 등) 이번 방문 동안만 유지한다
  }
};

/**
 * 볼륨을 새로 고친 뒤와 다음 방문에도 유지한다(localStorage, 모든 탭이 같은 값을 쓴다).
 * 저장된 값은 마운트한 뒤에 읽는다. 첫 렌더부터 읽으면 서버가 그린 기본 볼륨과 달라 hydration이 어긋난다.
 * 볼륨을 구독해 다시 그리지 않도록, 스토어의 변경을 직접 듣는다.
 */
export function useVolumePersistence() {
  useEffect(() => {
    const saved = readSavedVolume();
    if (saved !== null) usePlayerStore.getState().setVolume(saved);

    return usePlayerStore.subscribe((state, prev) => {
      if (state.volume !== prev.volume) saveVolume(state.volume);
    });
  }, []);
}
