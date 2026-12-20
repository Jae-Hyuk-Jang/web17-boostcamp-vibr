'use client';

import { useRef, useState } from 'react';
import { Pause, Play, SkipBack, SkipForward, VolumeX, Volume1, Volume2 } from 'lucide-react';
import { useOutsideMouseDown } from '@/hooks/useOutsideMouseDown';
import Slider from '@/ui/Slider';
import Button from '@/ui/Button';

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
    <div ref={wrapRef} className="relative">
      {/* layout 안 밀리게: wrapper는 아이콘 크기만 차지 */}
      <div className="w-5 h-5" />

      {/* pill 전체를 absolute로 띄움(아이콘+슬라이더가 한 덩어리) */}
      <div
        className={[
          'absolute left-0 top-1/2 -translate-y-1/2',
          'rounded-full overflow-hidden',
          'transition-[width,opacity] duration-200 ease-out',
          isOpen ? `w-24 opacity-100` : `w-10 opacity-100`,
          // isOpen/hover일 때만 배경이 생김 (닫힌 기본 상태는 투명)
          isOpen ? 'bg-darkblue/15 backdrop-blur-sm' : 'bg-transparent',
          // hover 시에만 아이콘 색이 primary로 변경
          isOpen ? 'text-primary' : 'text-gray-2 hover:text-primary',
        ].join(' ')}
      >
        <div className="flex items-center">
          {/* 아이콘 버튼: 기본은 배경 없음(요구사항) */}
          <button
            type="button"
            onClick={handleToggle}
            disabled={disabled}
            aria-label="볼륨"
            aria-expanded={isOpen}
            title="볼륨"
            className="p-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Icon className="w-5 h-5" />
          </button>

          {/* 열었을 때만 그린다. 닫힌 채로 남겨 두면 보이지 않는 막대로 Tab이 간다 */}
          {isOpen && (
            <div className="pr-3 animate-fade-in">
              <Slider
                value={value}
                max={1}
                step={0.05}
                aria-label="볼륨"
                valueText={`${Math.round(value * 100)}%`}
                onChange={onChange}
                disabled={disabled}
                className="w-12"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
