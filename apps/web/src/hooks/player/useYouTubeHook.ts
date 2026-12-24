'use client';

import { useEffect, useState } from 'react';
import { PlayerProgress } from '@/hooks/player/player.types';
import { YOUTUBE_PLAYER_TICK_INTERVAL_MS } from '@/constants';
import { clampMs } from '@/utils';
import { useYouTubePlayer } from './useYouTubePlayer';
import { useYouTubeSync } from './useYouTubeSync';

export function useYouTubeHook() {
  const [progress, setProgress] = useState<PlayerProgress>({ positionMs: 0, durationMs: 0 });
  const [isTicking, setIsTicking] = useState(false);

  /**
   * 플레이어 인스턴스 생성
   * 생성 시 이벤트 핸들러 등록
   */
  const { containerRef, playerRef, ready: isReady } = useYouTubePlayer({ setProgress, setIsTicking });

  // 길이를 함수 밖에서 읽어, 컴파일러가 progress 전체가 아니라 길이에 기대게 한다.
  // progress에 기대면 재생 위치가 바뀔 때마다 seekToMs가 새로 만들어지고, 이것을 받는 화면(표지)이 함께 다시 그려진다
  const { durationMs } = progress;

  /** 재생 위치 막대에서 손을 뗄 때 그 자리로 옮긴다 */
  const seekToMs = (ms: number) => {
    const player = playerRef.current;
    if (!player) return;

    const rawDuration = player.getDuration();
    const metaMs = rawDuration > 0 ? Math.floor(rawDuration * 1000) : 0;
    const maxMs = metaMs > 0 ? metaMs : durationMs;

    if (maxMs <= 0) return;

    const nextMs = clampMs(ms, maxMs);
    player.seekTo(nextMs / 1000, true);

    setProgress((prev) => ({ ...prev, positionMs: nextMs, durationMs: maxMs || prev.durationMs }));
  };

  /**
   * volume 동기화
   * video 교체
   * 에러메시지 초기화
   * 재생/일시정지 제어
   */
  useYouTubeSync({ ready: isReady, playerRef, setProgress });

  // 재생 중이면 YOUTUBE_PLAYER_TICK_INTERVAL_MS마다 플레이어의 재생 위치를 읽어 온다. YouTube는 위치가 바뀔 때 알려 주지 않는다
  useEffect(() => {
    if (!isTicking) return;

    const id = window.setInterval(() => {
      const sec = playerRef.current?.getCurrentTime();
      if (sec !== undefined && sec >= 0) setProgress((prev) => ({ ...prev, positionMs: Math.floor(sec * 1000) }));
    }, YOUTUBE_PLAYER_TICK_INTERVAL_MS);

    return () => window.clearInterval(id);
  }, [isTicking, playerRef]);

  return {
    containerRef,
    ...progress,
    seekToMs,
  };
}
