'use client';

import { useSyncExternalStore } from 'react';

const subscribeResize = (onChange: () => void) => {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
};

/** 창 폭이 기준(기본 1024px = lg)보다 좁은지. 서버와 첫 하이드레이션에서는 false다 */
export default function useIsMobile(breakpoint = 1024) {
  return useSyncExternalStore(
    subscribeResize,
    () => window.innerWidth < breakpoint,
    () => false,
  );
}
