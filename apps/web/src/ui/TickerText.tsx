'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './TickerText.module.css';

type Props = {
  text: string;
  className?: string;
  title?: string;
  /** 초/바퀴 */
  durationSec?: number;
  /** 텍스트 사이 간격(px) */
  gapPx?: number;
  /** hover일 때만 재생할지 (데스크탑 기준) */
  playOnHover?: boolean;
};

export default function TickerText({ text, className, title, durationSec = 8, gapPx = 24, playOnHover = true }: Props) {
  const tickerClassName = className ? `${styles.ticker} ${className}` : styles.ticker;
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLSpanElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const [isOverflowed, setIsOverflowed] = useState(false);
  const [isMobileRunning, setIsMobileRunning] = useState(false);

  // hover가 없거나 coarse pointer면 모바일/태블릿 취급
  const isTouchLike =
    typeof window !== 'undefined' && (window.matchMedia?.('(hover: none)').matches || window.matchMedia?.('(pointer: coarse)').matches);

  const resetToStart = () => {
    const el = trackRef.current;
    if (!el) return;

    // 애니메이션 끄고 → 다음 프레임에 다시 세팅(= 시작 위치로 리셋)
    el.style.animation = 'none';
    requestAnimationFrame(() => {
      el.style.animation = `vibr-ticker ${Math.max(2, durationSec)}s linear infinite`;
      // 데스크탑 hover 모드면 paused 기본, 모바일은 상태에 따라
      el.style.animationPlayState = isTouchLike ? (isMobileRunning ? 'running' : 'paused') : playOnHover ? 'paused' : 'running';
    });
  };

  useEffect(() => {
    const measure = () => {
      const wrap = wrapRef.current;
      const span = measureRef.current;
      if (!wrap || !span) return;

      const isOverflow = span.scrollWidth > wrap.clientWidth + 4;
      setIsOverflowed(isOverflow);

      // overflow가 아니면 모바일 토글 상태도 꺼줌
      if (!isOverflow) setIsMobileRunning(false);
    };

    measure();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro && wrapRef.current) ro.observe(wrapRef.current);

    window.addEventListener('resize', measure);
    // 웹 폰트를 받기 전에 잰 넓이는 대신 그린 글꼴의 넓이다. 받은 뒤에 다시 재지 않으면 칸에 들어가는 글자도 흐른다
    const fonts = typeof document.fonts === 'undefined' ? null : document.fonts;
    fonts?.addEventListener('loadingdone', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
      fonts?.removeEventListener('loadingdone', measure);
    };
  }, [text]);

  // overflow 아니면 그냥 truncate
  if (!isOverflowed) {
    return (
      <div ref={wrapRef} className={tickerClassName} title={title ?? text}>
        <span ref={measureRef} className={styles.text}>
          {text}
        </span>
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      className={tickerClassName}
      title={title ?? text}
      // 모바일: 탭으로 토글
      onClick={() => {
        if (!isTouchLike) return;
        setIsMobileRunning((prev) => !prev);
      }}
    >
      <style>{`
        @keyframes vibr-ticker {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>

      <div
        ref={trackRef}
        className={styles.track}
        style={{
          animationName: 'vibr-ticker',
          animationDuration: `${Math.max(2, durationSec)}s`,
          animationTimingFunction: 'linear',
          animationIterationCount: 'infinite',
          // 데스크탑: hover 전용이면 paused 기본 / 모바일: isMobileRunning 따라감
          animationPlayState: isTouchLike ? (isMobileRunning ? 'running' : 'paused') : playOnHover ? 'paused' : 'running',
          cursor: isTouchLike ? 'pointer' : 'default',
        }}
        // 데스크탑 hover
        onMouseEnter={(e) => {
          if (isTouchLike) return;
          if (!playOnHover) return;
          (e.currentTarget as HTMLDivElement).style.animationPlayState = 'running';
        }}
        onMouseLeave={(e) => {
          if (isTouchLike) return;
          if (!playOnHover) return;

          const el = e.currentTarget as HTMLDivElement;
          el.style.animation = 'none';
          requestAnimationFrame(() => {
            el.style.animation = `vibr-ticker ${Math.max(2, durationSec)}s linear infinite`;
            el.style.animationPlayState = 'paused';
          });
        }}
      >
        <div className={styles.copy} style={{ paddingRight: gapPx }}>
          <span ref={measureRef}>{text}</span>
          <span style={{ width: gapPx, display: 'inline-block' }} />
        </div>

        <div className={styles.copy} aria-hidden="true" style={{ paddingRight: gapPx }}>
          <span>{text}</span>
          <span style={{ width: gapPx, display: 'inline-block' }} />
        </div>
      </div>

      {/* 모바일에서 토글 시, 멈추면 즉시 시작 위치로 리셋 */}
      <MobileResetEffect enabled={isTouchLike} running={isMobileRunning} onStop={resetToStart} />
    </div>
  );
}

// running -> false가 되는 순간 resetToStart 호출
function MobileResetEffect({ enabled, running, onStop }: { enabled: boolean; running: boolean; onStop: () => void }) {
  const prevRef = useRef<boolean>(running);

  useEffect(() => {
    if (!enabled) return;

    const isPreviouslyRunning = prevRef.current;
    prevRef.current = running;

    if (isPreviouslyRunning === true && running === false) {
      onStop();
    }
  }, [enabled, running, onStop]);

  return null;
}
