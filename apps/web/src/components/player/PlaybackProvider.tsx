'use client';

import React, { createContext, useContext, type ComponentType, type ReactNode } from 'react';
import { MusicProvider } from '@repo/dto/values';
import { usePlayerStore } from '@/stores';
import type { PlaybackEngine } from '@/hooks/player/player.types';
import { useItunesHook } from '@/hooks/player/useItunesHook';
import { useYouTubeHook } from '@/hooks/player/useYouTubeHook';

type EngineProps = { children: (engine: PlaybackEngine) => ReactNode };
type EngineComponent = ComponentType<EngineProps>;

/**
 * provider → 재생 엔진 컴포넌트 매핑.
 * 향후 재생 프로바이더가 추가되면 이 레지스트리에 항목만 추가하면 된다.
 * APPLE은 현재 별도 재생 로직이 없어 ITUNES와 동일한 엔진을 쓴다(기존 usePlayback의
 * "YouTube가 아니면 iTunes" 기본 동작과 동일).
 */
const ENGINE_REGISTRY: Record<MusicProvider, EngineComponent> = {
  [MusicProvider.APPLE]: ItunesEngine,
  [MusicProvider.ITUNES]: ItunesEngine,
  [MusicProvider.YOUTUBE]: YouTubeEngine,
};

const DEFAULT_ENGINE_PROVIDER = MusicProvider.ITUNES;

function ItunesEngine({ children }: EngineProps) {
  const { positionMs, durationMs, seekToMs } = useItunesHook();

  return <>{children({ containerRef: null, seekToMs, positionMs, durationMs })}</>;
}

function YouTubeEngine({ children }: EngineProps) {
  const { containerRef, positionMs, durationMs, seekToMs } = useYouTubeHook();

  return <>{children({ containerRef, seekToMs, positionMs, durationMs })}</>;
}

type PlaybackRefsValue = Pick<PlaybackEngine, 'containerRef' | 'seekToMs'>;
type PlaybackProgressValue = Pick<PlaybackEngine, 'positionMs' | 'durationMs'>;

const PlaybackRefsContext = createContext<PlaybackRefsValue | null>(null);
const PlaybackProgressContext = createContext<PlaybackProgressValue | null>(null);

function PlaybackContexts({ engine, children }: { engine: PlaybackEngine; children: React.ReactNode }) {
  // 거의 안 변하는 값들만(cover는 이것만 구독)
  const refsValue: PlaybackRefsValue = { containerRef: engine.containerRef, seekToMs: engine.seekToMs };

  // tick으로 자주 변하는 값들만(progress는 이것만 구독)
  const progressValue: PlaybackProgressValue = { positionMs: engine.positionMs, durationMs: engine.durationMs };

  return (
    <PlaybackRefsContext.Provider value={refsValue}>
      <PlaybackProgressContext.Provider value={progressValue}>{children}</PlaybackProgressContext.Provider>
    </PlaybackRefsContext.Provider>
  );
}

export function PlaybackProvider({ children }: { children: React.ReactNode }) {
  const provider = usePlayerStore((s) => s.currentMusic?.provider);
  const Engine = (provider && ENGINE_REGISTRY[provider]) || ENGINE_REGISTRY[DEFAULT_ENGINE_PROVIDER];

  return <Engine>{(engine) => <PlaybackContexts engine={engine}>{children}</PlaybackContexts>}</Engine>;
}

export function usePlaybackRefs() {
  const v = useContext(PlaybackRefsContext);
  if (!v) throw new Error('usePlaybackRefs must be used within PlaybackProvider');
  return v;
}

export function usePlaybackProgress() {
  const v = useContext(PlaybackProgressContext);
  if (!v) throw new Error('usePlaybackProgress must be used within PlaybackProvider');
  return v;
}
