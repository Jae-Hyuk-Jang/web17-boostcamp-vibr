'use client';

import { useEffect, useRef } from 'react';

type Options = { maxHeightPx?: number };

export default function useAutoResizeTextarea(value: string, { maxHeightPx = 120 }: Options = {}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    // 높이에는 테두리도 들어가는데(border-box) scrollHeight는 테두리를 빼고 잰다. 더하지 않으면 한 줄일 때도 테두리만큼 넘친다
    const borderHeight = el.offsetHeight - el.clientHeight;
    el.style.height = `${Math.min(el.scrollHeight + borderHeight, maxHeightPx)}px`;
  }, [value, maxHeightPx]);

  return ref;
}
