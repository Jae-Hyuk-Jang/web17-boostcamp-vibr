'use client';

import { useEffect, useRef } from 'react';

type Options = {
  isOpen: boolean;
  onClose: () => void;
};

// 지금 열려 있는 것들의 닫기 함수를 연 순서대로 둔다. 뒤로가기와 Escape는 맨 나중에 연 것(맨 위에 그려진 것)만 닫는다.
// 리스너를 하나만 두고 이벤트마다 한 번만 고른다. 열린 것마다 리스너를 두면, 브라우저가 리스너 사이에 React의 다시 그리기를
// 끝내서 위의 것이 닫히자마자 아래 것이 자기가 맨 위라고 보고 같은 뒤로가기에 함께 닫힌다(검색 시트 위의 보관함 저장 모달).
const openLayers: Array<() => void> = [];
const closeTop = () => openLayers.at(-1)?.();

// 히스토리 항목에 남기는 표시. 무언가를 연 화면의 원래 항목은 depth 0이고, 그 위에 쌓은 항목은 1부터다.
// 뒤로가기가 아닌 방법으로 닫으면 쌓은 항목이 남는다. 그때 history.back()으로 되돌리면 닫으면서 하는 페이지 이동이 취소될 수 있어,
// 남겨 두었다가 다음에 열 때 다시 쓰고, 뒤로가기로 지나갈 때는 건너뛴다.
type EntryMark = { id: number; depth: number };
const readMark = () => (history.state as { vibrLayer?: EntryMark } | null)?.vibrLayer;
let currentMark: EntryMark | undefined;

const ensureEntry = () => {
  const mark = readMark();
  if (!mark || mark.depth < openLayers.length) {
    const below = mark ?? { id: Date.now(), depth: 0 };
    if (!mark) history.replaceState({ ...history.state, vibrLayer: below }, '');
    history.pushState({ vibrLayer: { id: below.id, depth: below.depth + 1 } }, '');
  }
  currentMark = readMark();
};

const handlePopState = () => {
  const from = currentMark;
  currentMark = readMark();
  if (openLayers.length > (currentMark?.depth ?? 0)) {
    closeTop();
    return;
  }
  // 닫힌 뒤 남은 항목에서 돌아온 것이라 화면에 바뀐 것이 없다. 한 번 더 돌아간다
  const isFromLeftover = from !== undefined && from.id === currentMark?.id && from.depth > currentMark.depth;
  if (isFromLeftover) history.back();
};

const handleKeyDown = (e: KeyboardEvent) => {
  // 한글을 조합하는 중의 Escape는 조합을 끝내는 키다
  if (e.key === 'Escape' && !e.isComposing) closeTop();
};

if (typeof window !== 'undefined') {
  currentMark = readMark(); // 남은 항목에서 새로 고친 경우
  window.addEventListener('popstate', handlePopState);
  window.addEventListener('keydown', handleKeyDown);
}

/** 화면 위에 뜬 것이 있는지. 그 아래의 것(사이드 드로어)이 Escape와 바깥 클릭을 양보할 때 본다 */
export const hasOpenLayer = () => openLayers.length > 0;

type DismissDetails = { reason: string; cancel: () => void; allowPropagation: () => void };

/**
 * Base UI 대화상자의 onOpenChange에 넘긴다. 배경 클릭과 밀어서 닫기는 Base UI가 알려 주는 대로 닫고,
 * Escape는 이 파일의 리스너에 맡긴다. 둘 다 처리하면 겹쳐 열린 것이 Escape 한 번에 모두 닫힌다.
 */
export const dismissWith = (onClose: () => void) => (_isOpen: boolean, details: DismissDetails) => {
  if (details.reason === 'escape-key') {
    details.cancel();
    details.allowPropagation();
    return;
  }
  onClose();
};

/**
 * 화면 위에 뜨는 것을 뒤로가기와 Escape로 닫게 한다. 모달과 모바일 시트는 틀(ModalShell, MobileBottomSheet)이 이미 부른다.
 * 열릴 때 히스토리 항목을 쌓아, 뒤로가기가 페이지를 떠나지 않고 닫기로 쓰이게 한다.
 * 여러 개가 겹쳐 열려 있으면 맨 나중에 연 것만 닫는다. 닫는 방법(애니메이션, 스토어 갱신)은 쓰는 쪽이 onClose로 정한다.
 */
export function useCloseOnBackOrEscape({ isOpen, onClose }: Options) {
  // 열린 동안 닫는 함수가 바뀌어도 다시 등록하지 않고, 불릴 때의 함수를 부른다
  const latestOnClose = useRef(onClose);
  useEffect(() => {
    latestOnClose.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const close = () => latestOnClose.current();
    openLayers.push(close);
    ensureEntry();
    return () => {
      openLayers.splice(openLayers.indexOf(close), 1);
    };
  }, [isOpen]);
}
