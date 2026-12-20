'use client';

import { useRef, useState } from 'react';
import { Pause, Play, SkipBack, SkipForward, VolumeX, Volume1, Volume2 } from 'lucide-react';
import { useOutsideMouseDown } from '@/hooks/useOutsideMouseDown';
import Slider from '@/ui/Slider';
import Button from '@/ui/Button';
import styles from './NowPlayingControlsStatic.module.css';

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

export default function NowPlayingControlsStatic({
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
    <div className={styles.controls}>
      <div className={styles.balance} />
      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          onClearPlayError();
          onPrev();
        }}
        disabled={!enabled || !canPrev}
        aria-label={canPrev ? '이전 곡' : '이전 곡 없음'}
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
      >
        {enabled && isPlaying ? <Pause /> : <Play className={styles.playIcon} />}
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
      >
        <SkipForward />
      </Button>

      <VolumeControl value={volume} onChange={onVolumeChange} disabled={!enabled} />
    </div>
  );
}

type VolumeControlProps = {
  value: number; // 0~1
  onChange: (value: number) => void;
  disabled?: boolean;
};

const getVolumeIcon = (value: number) => {
  if (value <= 0.001) return VolumeX;
  if (value < 0.5) return Volume1;
  return Volume2;
};

function VolumeControl({ value, onChange, disabled = false }: VolumeControlProps) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const Icon = getVolumeIcon(value);

  useOutsideMouseDown(wrapRef, isOpen, () => setIsOpen(false));

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen((p) => !p);
  };

  return (
    <div ref={wrapRef} className={styles.volume}>
      <div className={styles.volumeSpace} />

      <div className={styles.pill} data-open={isOpen}>
        <div className={styles.pillRow}>
          {/* 아이콘 버튼: 기본은 배경 없음(요구사항) */}
          <button
            type="button"
            onClick={handleToggle}
            disabled={disabled}
            aria-label="볼륨"
            aria-expanded={isOpen}
            title="볼륨"
            className={styles.volumeButton}
          >
            <Icon className={styles.volumeIcon} />
          </button>

          {/* 열었을 때만 그린다. 닫힌 채로 남겨 두면 보이지 않는 막대로 Tab이 간다 */}
          {isOpen && (
            <div className={styles.volumeSlider}>
              <Slider
                value={value}
                max={1}
                step={0.05}
                aria-label="볼륨"
                valueText={`${Math.round(value * 100)}%`}
                onChange={onChange}
                disabled={disabled}
                className={styles.volumeSliderBar}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
