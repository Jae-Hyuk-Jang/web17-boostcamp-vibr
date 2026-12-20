'use client';

import { useRef, type TouchEvent } from 'react';
import { useRouter } from 'next/navigation';

// 이만큼 움직이기 전에는 가로로 미는지 세로로 스크롤하는지 정하지 않는다
const DIRECTION_SLOP_PX = 8;
// 화면 폭의 이만큼보다 더 밀어야 뒤로 간다
const BACK_RATIO = 0.3;
const SLIDE_MS = 300;

/**
 * 화면을 오른쪽으로 밀면 손가락을 따라 움직이다가, 충분히 밀고 놓으면 밀려 나가며 뒤로 간다.
 * 세로로 움직이면 스크롤로 두고, 사진 넘기기([data-swipe-carousel]) 위에서 시작한 터치는 사진에 맡긴다.
 */
export default function useSwipeBack<T extends HTMLElement>() {
  const router = useRouter();
  const ref = useRef<T>(null);
  // isHorizontal: 아직 모름(null), 가로로 미는 중(true), 따라가지 않는 터치(false)
  const swipe = useRef({ startX: 0, startY: 0, isHorizontal: null as boolean | null });

  const slideTo = (transform: string) => {
    if (!ref.current) return;
    ref.current.style.transition = `transform ${SLIDE_MS}ms ease-out`;
    ref.current.style.transform = transform;
  };

  const handleTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    // 사진 위에서 시작한 터치도 시작점을 새로 적어 둬야, 지난 터치의 시작점으로 화면이 끌려가지 않는다
    const isOnCarousel = Boolean((e.target as HTMLElement).closest('[data-swipe-carousel]'));
    swipe.current = { startX: t.clientX, startY: t.clientY, isHorizontal: isOnCarousel ? false : null };
  };

  const handleTouchMove = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - swipe.current.startX;
    const dy = t.clientY - swipe.current.startY;

    if (swipe.current.isHorizontal === null) {
      if (Math.abs(dx) < DIRECTION_SLOP_PX && Math.abs(dy) < DIRECTION_SLOP_PX) return;
      swipe.current.isHorizontal = Math.abs(dx) > Math.abs(dy);
    }
    if (!swipe.current.isHorizontal || dx <= 0 || !ref.current) return;

    ref.current.style.transition = 'none';
    ref.current.style.transform = `translateX(${dx}px)`;
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (!swipe.current.isHorizontal) return;
    const t = e.changedTouches[0];
    if (!t) return;
    swipe.current.isHorizontal = null;

    const dx = t.clientX - swipe.current.startX;
    if (dx > window.innerWidth * BACK_RATIO) {
      slideTo('translateX(100%)');
      setTimeout(() => router.back(), SLIDE_MS);
    } else {
      slideTo('translateX(0)');
    }
  };

  return { ref, swipeHandlers: { onTouchStart: handleTouchStart, onTouchMove: handleTouchMove, onTouchEnd: handleTouchEnd } };
}
