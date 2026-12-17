'use client';

import { useState, type PointerEvent } from 'react';
import { twMerge } from 'tailwind-merge';
import { clamp, clamp01 } from '@/utils/clamp';

interface SliderProps {
  value: number;
  max: number;
  /** 화살표 키 한 번에 움직이는 양. Page Up/Down은 전체의 10%, Home/End는 처음과 끝이다 */
  step: number;
  /** 스크린리더가 읽을 이름 */
  'aria-label': string;
  /** 스크린리더가 읽을 지금 값(예: "20초 / 3분 30초"). 없으면 숫자를 읽는다 */
  valueText?: string;
  /** 끄는 동안 계속 부른다(볼륨) */
  onChange?: (value: number) => void;
  /** 손을 뗐을 때와 키보드로 옮겼을 때 한 번 부른다(재생 위치) */
  onCommit?: (value: number) => void;
  disabled?: boolean;
  /** 자리와 너비만 준다 */
  className?: string;
}

/**
 * 끌어서 값을 고르는 막대(재생 위치, 볼륨). 막대 어디를 눌러도 그 자리로 가고, 끄는 동안에는 손을 따라간다.
 * 끄기는 직접 처리하고(iOS의 range 입력은 손잡이를 정확히 잡아야만 움직인다), 키보드와 스크린리더는 안에 둔
 * 브라우저의 range 입력으로 쓴다. 손가락으로 위아래를 미는 스크롤은 막지 않으며, 브라우저가 스크롤을 시작해
 * 끌기를 가져가면(pointercancel) 끌던 값을 버린다.
 */
export default function Slider({
  value,
  max,
  step,
  'aria-label': ariaLabel,
  valueText,
  onChange,
  onCommit,
  disabled = false,
  className,
}: SliderProps) {
  // 끄는 동안의 값. 끄는 동안에는 바깥에서 오는 값(재생 위치)이 바뀌어도 손을 따라간다
  const [draft, setDraft] = useState<number | null>(null);
  const shown = draft ?? value;
  const percent = max > 0 ? clamp((shown / max) * 100, 0, 100) : 0;

  const valueAt = (e: PointerEvent<HTMLDivElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    if (width <= 0) return 0;
    return clamp01((e.clientX - left) / width) * max;
  };

  const move = (next: number) => {
    setDraft(next);
    onChange?.(next);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || max <= 0 || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    move(valueAt(e));
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (draft !== null) move(valueAt(e));
  };

  const handlePointerUp = () => {
    if (draft === null) return;
    onCommit?.(draft);
    setDraft(null);
  };

  const handleKeyboardChange = (next: number) => {
    onChange?.(next);
    onCommit?.(next);
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => setDraft(null)}
      className={twMerge(
        'group/slider relative flex h-6 w-full touch-pan-y select-none items-center',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        className,
      )}
    >
      <div className="h-2 w-full overflow-hidden rounded-full border border-primary bg-gray-3 group-has-focus-visible/slider:outline-2 group-has-focus-visible/slider:outline-offset-2 group-has-focus-visible/slider:outline-primary">
        <div className="h-full rounded-full bg-accent-cyan" style={{ width: `${percent}%` }} />
      </div>
      {/* 키보드와 스크린리더용. 보이지 않고 누를 수 없다(끄기는 바깥 div가 받는다) */}
      <input
        type="range"
        min={0}
        max={max}
        step={step}
        value={shown}
        disabled={disabled}
        onChange={(e) => handleKeyboardChange(Number(e.target.value))}
        aria-label={ariaLabel}
        aria-valuetext={valueText}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
      />
    </div>
  );
}
