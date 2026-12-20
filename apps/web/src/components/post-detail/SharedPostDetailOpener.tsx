'use client';

import { useEffect } from 'react';
import { MODAL_TYPES, useModalStore } from '@/stores';

interface SharedPostDetailOpenerProps {
  postId: string;
}

/** 공유 링크(/post/[id])로 들어오면 그 글의 상세 모달을 연다. 화면에는 아무것도 그리지 않는다 */
export default function SharedPostDetailOpener({ postId }: SharedPostDetailOpenerProps) {
  const openModal = useModalStore((s) => s.openModal);

  useEffect(() => {
    openModal(MODAL_TYPES.POST_DETAIL, { postId });
  }, [postId, openModal]);

  return null;
}
