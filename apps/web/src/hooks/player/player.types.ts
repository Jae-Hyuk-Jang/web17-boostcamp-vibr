import type { RefObject } from 'react';

export type PlayerProgress = {
  positionMs: number;
  durationMs: number;
};

export type Playback = PlayerProgress & {
  seekToMs: (ms: number) => void;
};

/**
 * 재생 엔진(iTunes/YouTube 등) 공통 인터페이스.
 * ENGINE_REGISTRY의 각 Engine 컴포넌트가 이 형태로 결과를 넘긴다.
 */
export interface PlaybackEngine {
  containerRef: RefObject<HTMLDivElement | null> | null;
  seekToMs: (ms: number) => void;
  positionMs: number;
  durationMs: number;
}
