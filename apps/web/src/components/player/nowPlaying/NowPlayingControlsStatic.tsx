'use client';

import React, { memo } from 'react';
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import VolumeControl from '../VolumeControl';
import Button from '@/components/ui/Button';

type Props = {
  enabled: boolean;

  isPlaying: boolean;
  canPrev: boolean;
  canNext: boolean;

  onClearPlayError: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;

  volume: number;
  onVolumeChange: (v: number) => void;
};

function NowPlayingControlsStaticBase({
  enabled,
  isPlaying,
  canPrev,
  canNext,
  onClearPlayError,
  onTogglePlay,
  onPrev,
  onNext,
  volume,
  onVolumeChange,
}: Props) {
  return (
    <div className="relative flex items-center justify-center gap-4">
      <div className="w-5 aspect-square" />
      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          onClearPlayError();
          onPrev();
        }}
        disabled={!enabled || !canPrev}
        aria-label={canPrev ? '이전 곡' : '이전 곡 없음'}
        title={canPrev ? '이전 곡' : '이전 곡 없음'}
      >
        <SkipBack />
      </Button>

      <Button
        size="icon-lg"
        onClick={() => {
          onClearPlayError();
          onTogglePlay();
        }}
        disabled={!enabled}
        aria-label={isPlaying ? '일시정지' : '재생'}
        title={isPlaying ? '일시정지' : '재생'}
      >
        {enabled && isPlaying ? <Pause /> : <Play className="ml-0.5" />}
      </Button>

      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          onClearPlayError();
          onNext();
        }}
        disabled={!enabled || !canNext}
        aria-label={canNext ? '다음 곡' : '다음 곡 없음'}
        title={canNext ? '다음 곡' : '다음 곡 없음'}
      >
        <SkipForward />
      </Button>

      <VolumeControl value={volume} onChange={onVolumeChange} disabled={!enabled} />
    </div>
  );
}

export default memo(NowPlayingControlsStaticBase);
