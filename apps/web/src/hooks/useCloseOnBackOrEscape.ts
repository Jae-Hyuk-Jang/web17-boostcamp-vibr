'use client';

import { useEffect, useRef } from 'react';

type Options = {
  isOpen: boolean;
  onClose: () => void;
  /** 히스토리 항목에 남기는 이름. 열린 채로 이 값이 바뀌면(모달 종류가 바뀔 때) 항목을 하나 더 쌓는다. */
  layer: string;
};

// 지금 열려 있는 것들의 닫기 함수를 연 순서대로 둔다. 뒤로가기와 Escape는 맨 나중에 연 것(맨 위에 그려진 것)만 닫는다.
// 리스너를 하나만 두고 이벤트마다 한 번만 고른다. 열린 것마다 리스너를 두면, 브라우저가 리스너 사이에 React의 다시 그리기를
// 끝내서 위의 것이 닫히자마자 아래 것이 자기가 맨 위라고 보고 같은 뒤로가기에 함께 닫힌다(검색 시트 위의 보관함 저장 모달).
const openLayers: Array<() => void> = [];

const closeTop = () => openLayers.at(-1)?.();
const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') closeTop();
};

/**
 * 화면 위에 뜨는 것(모달, 모바일 패널, 풀 플레이어)을 뒤로가기와 Escape로 닫게 한다.
 * 열릴 때 히스토리 항목을 하나 쌓아, 뒤로가기가 페이지를 떠나지 않고 닫기로 쓰이게 한다.
 * 여러 개가 겹쳐 열려 있으면 맨 나중에 연 것만 닫는다. 닫는 방법(애니메이션, 스토어 갱신)은 쓰는 쪽이 onClose로 정한다.
 */
export function useCloseOnBackOrEscape({ isOpen, onClose, layer }: Options) {
  // 열린 동안 닫는 함수가 바뀌어도 다시 등록하지 않고, 불릴 때의 함수를 부른다
  const latestOnClose = useRef(onClose);
  useEffect(() => {
    latestOnClose.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    history.pushState({ vibrLayer: layer }, '');
    const close = () => latestOnClose.current();
    if (openLayers.length === 0) {
      window.addEventListener('popstate', closeTop);
      window.addEventListener('keydown', handleKeyDown);
    }
    openLayers.push(close);
    return () => {
      openLayers.splice(openLayers.indexOf(close), 1);
      if (openLayers.length === 0) {
        window.removeEventListener('popstate', closeTop);
        window.removeEventListener('keydown', handleKeyDown);
      }
    };
  }, [isOpen, layer]);
}
