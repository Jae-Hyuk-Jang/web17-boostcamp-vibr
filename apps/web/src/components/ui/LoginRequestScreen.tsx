'use client';

import { useEffect } from 'react';
import { MODAL_TYPES, useModalStore } from '@/stores';
import { BadgeAlert } from 'lucide-react';

/** 로그인해야 쓸 수 있는 화면에 비로그인으로 들어왔을 때 보여 준다. 들어오자마자 로그인 창을 띄운다. */

export default function LoginRequestScreen() {
  const openModal = useModalStore((s) => s.openModal);

  useEffect(() => {
    // 세션이 만료돼 로그인 창이 이미 떠 있으면 그 안내를 덮지 않는다
    const { isOpen, modalType } = useModalStore.getState();
    if (isOpen && modalType === MODAL_TYPES.LOGIN) return;
    useModalStore.getState().openModal(MODAL_TYPES.LOGIN);
  }, []);

  const handleOpenLoginModal = () => openModal(MODAL_TYPES.LOGIN);

  return (
    <div className="h-full flex flex-col justify-center items-center">
      <BadgeAlert className="h-24 w-24" />
      <h2 className="text-2xl font-bold mt-8 mb-12">로그인이 필요합니다.</h2>
      <button
        title="로그인"
        onClick={handleOpenLoginModal}
        className="bg-accent-yellow px-6 py-4 font-medium rounded-lg hover:bg-amber-300 transition-colors duration-200"
      >
        로그인하러 가기
      </button>
    </div>
  );
}
