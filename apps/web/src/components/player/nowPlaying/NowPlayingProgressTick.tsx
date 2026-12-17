'use client';

import type { MusicResponseDto as Music } from '@repo/dto';
import React, { memo, useMemo } from 'react';
import { formatMs, formatMsInWords } from '@/utils';
import Slider from '@/ui/Slider';
import { usePlaybackProgress, usePlaybackRefs } from './PlaybackProvider';

type Props = {
  currentMusic: Music | null;
};

function NowPlayingProgressTickBase({ currentMusic }: Props) {
  const { positionMs, durationMs: rawDurationMs } = usePlaybackProgress();
  const { seekToMs } = usePlaybackRefs();

  const isEnabled = Boolean(currentMusic);

  const durationMs = useMemo(() => {
    if (!currentMusic) return 0;
    return rawDurationMs > 0 ? rawDurationMs : currentMusic.durationMs;
  }, [currentMusic, rawDurationMs]);

  const currentText = useMemo(() => formatMs(positionMs), [positionMs]);
  const durationText = useMemo(() => formatMs(durationMs), [durationMs]);

  return (
    <div className={`mb-3${isEnabled ? '' : ' opacity-50'}`}>
      {/* 막대 위아래로 누르는 자리가 8px씩 있다. 위로는 그만큼 당기고 시간 글자는 그만큼 덜 띄워, 막대와 글자를 전과 같은 자리에 둔다 */}
      <Slider
        value={positionMs}
        max={durationMs}
        step={1000}
        aria-label="재생 위치"
        valueText={`${formatMsInWords(positionMs)} / ${formatMsInWords(durationMs)}`}
        onCommit={seekToMs}
        disabled={!isEnabled || durationMs <= 0}
        className="-mt-2"
      />
      <div className="flex justify-between text-[11px] font-bold text-gray-2 mt-1">
        <span>{isEnabled ? currentText : '0:00'}</span>
        <span>{isEnabled ? durationText : '0:00'}</span>
      </div>
    </div>
  );
}

export default memo(NowPlayingProgressTickBase);
