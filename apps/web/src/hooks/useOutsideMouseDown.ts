'use client';

import { useEffect, type RefObject } from 'react';

/**
 * 열려 있는 동안(isActive) ref 바깥을 누르면 부른다. 메뉴, 검색 드롭다운, 볼륨 슬라이더, 사이드 드로어를 닫는 데 쓴다.
 * 누른 요소를 넘기므로, 닫지 않을 곳(모달 위 등)은 쓰는 쪽이 걸러 낸다.
 */
export function useOutsideMouseDown(ref: RefObject<HTMLElement | null>, isActive: boolean, onOutside: (target: Element) => void) {
  useEffect(() => {
    if (!isActive) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (e.target instanceof Element && !ref.current?.contains(e.target)) onOutside(e.target);
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [ref, isActive, onOutside]);
}
