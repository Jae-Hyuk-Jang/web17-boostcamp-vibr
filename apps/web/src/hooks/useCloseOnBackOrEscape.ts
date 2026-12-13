'use client';

import { useEffect, useRef } from 'react';

type Options = {
  isOpen: boolean;
  onClose: () => void;
  /** 히스토리 항목에 남기는 이름. 열린 채로 이 값이 바뀌면(모달 종류가 바뀔 때) 항목을 하나 더 쌓는다. */
  layer: string;
};

/**
 * 화면 위에 뜨는 것(모달, 모바일 패널, 풀 플레이어)을 뒤로가기와 Escape로 닫게 한다.
 * 열릴 때 히스토리 항목을 하나 쌓아, 뒤로가기가 페이지를 떠나지 않고 닫기로 쓰이게 한다.
 * 닫는 방법(애니메이션, 스토어 갱신)은 쓰는 쪽이 onClose로 정한다.
 */
export function useCloseOnBackOrEscape({ isOpen, onClose, layer }: Options) {
  // 리스너는 한 번만 등록하고, 불릴 때의 값을 읽는다
  const latest = useRef({ isOpen, onClose });
  useEffect(() => {
    latest.current = { isOpen, onClose };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) history.pushState({ vibrLayer: layer }, '');
  }, [isOpen, layer]);

  useEffect(() => {
    const closeIfOpen = () => {
      if (latest.current.isOpen) latest.current.onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeIfOpen();
    };
    window.addEventListener('popstate', closeIfOpen);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', closeIfOpen);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);
}
