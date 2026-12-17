'use client';

import { useEffect } from 'react';
import { MusicProvider } from '@repo/dto/values';

import useIsMobile from '@/hooks/useIsMobile';
import { usePlayerStore } from '@/stores';

type Params = {
  isFullPlayerOpen: boolean;
  openFullPlayer: () => void;
};

/**
 * 모바일(lg 미만)에서 YouTube 곡이 보이지 않는 플레이어로 재생되지 않게 한다.
 *
 * YouTube 정책은 화면에 보이지 않는 플레이어로 재생하는 것을 금지한다. 모바일에서는 YouTube iframe이 든
 * 패널이 풀 플레이어를 열었을 때만 보이므로 두 가지 규칙을 지킨다.
 * - YouTube 곡 재생이 시작되면 풀 플레이어를 연다(재생 중 곡이 YouTube로 바뀌거나 화면이 모바일 크기로 줄어든 경우 포함).
 * - 사용자가 풀 플레이어를 닫을 때 YouTube 곡이 재생 중이면 일시정지한다(`pauseIfHiddenYouTube`).
 *
 * 데스크톱에서는 패널이 항상 보이므로 아무것도 하지 않는다. iTunes 미리듣기는 대상이 아니다.
 */
export function useYouTubeVisiblePlayback({ isFullPlayerOpen, openFullPlayer }: Params) {
  const isMobile = useIsMobile();

  const isYouTubePlaying = usePlayerStore((s) => s.isPlaying && s.currentMusic?.provider === MusicProvider.YOUTUBE);

  useEffect(() => {
    if (!isMobile || !isYouTubePlaying || isFullPlayerOpen) return;
    openFullPlayer();
  }, [isMobile, isYouTubePlaying, isFullPlayerOpen, openFullPlayer]);

  // 사용자가 풀 플레이어를 닫는 모든 경로(X, ESC, 뒤로가기, 스와이프)에서 호출한다.
  // 닫기와 일시정지가 한 번에 그려지므로, 위 effect가 닫힌 풀 플레이어를 다시 열지 않는다
  const pauseIfHiddenYouTube = () => {
    if (!isMobile) return;

    const { isPlaying, currentMusic, pause } = usePlayerStore.getState();
    if (isPlaying && currentMusic?.provider === MusicProvider.YOUTUBE) pause();
  };

  return { pauseIfHiddenYouTube };
}
