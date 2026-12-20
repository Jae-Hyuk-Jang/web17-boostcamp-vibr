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

/** 한 바퀴에 걸리는 시간의 하한(초). 너무 빠르면 읽을 수 없다 */
const MIN_DURATION_SEC = 2;
/** 이보다 많이 넘칠 때만 흐르게 한다. 조금 넘치는 글자는 말줄임으로 둔다 */
const OVERFLOW_TOLERANCE_PX = 4;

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

  const loopSec = Math.max(MIN_DURATION_SEC, durationSec);
  // 터치 기기는 눌러서 켠 동안 흐른다. 데스크톱은 올렸을 때만 흐르게 했으면 멈춘 채로 둔다
  const shouldRun = isTouchLike ? isMobileRunning : !playOnHover;
  const playState = shouldRun ? 'running' : 'paused';

  const resetToStart = () => {
    const el = trackRef.current;
    if (!el) return;

    // 애니메이션 끄고 → 다음 프레임에 다시 세팅(= 시작 위치로 리셋)
    el.style.animation = 'none';
    requestAnimationFrame(() => {
      el.style.animation = `vibr-ticker ${loopSec}s linear infinite`;
      el.style.animationPlayState = playState;
    });
  };

  useEffect(() => {
    const measure = () => {
      const wrap = wrapRef.current;
      const span = measureRef.current;
      if (!wrap || !span) return;

      const isOverflow = span.scrollWidth > wrap.clientWidth + OVERFLOW_TOLERANCE_PX;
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
          animationDuration: `${loopSec}s`,
          animationTimingFunction: 'linear',
          animationIterationCount: 'infinite',
          animationPlayState: playState,
          cursor: isTouchLike ? 'pointer' : 'default',
        }}
        // 데스크탑 hover
        onMouseEnter={(e) => {
          if (isTouchLike) return;
          if (!playOnHover) return;
          (e.currentTarget as HTMLDivElement).style.animationPlayState = 'running';
        }}
        onMouseLeave={() => {
          if (isTouchLike || !playOnHover) return;
          resetToStart();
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
