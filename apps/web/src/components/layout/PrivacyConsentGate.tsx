'use client';

import { useEffect, useRef } from 'react';
import { MODAL_TYPES, useModalStore } from '@/stores';
import { useAuthMe } from '@/hooks/useAuthMe';
import { useRecentConsents } from '@/services/cache/privacy';

/** 로그인한 사용자가 약관에 한 번도 답한 적이 없으면 약관 동의 모달을 한 번 연다. 조회가 실패하면 열지 않는다 */
export default function PrivacyConsentGate() {
  const { isAuthenticated, isLoading } = useAuthMe();
  const openModal = useModalStore((s) => s.openModal);
  const { data: consents } = useRecentConsents(isAuthenticated && !isLoading);
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current || !consents) return;

    ranRef.current = true;
    const isPrivacyConsentNeeded = consents.length === 0;
    if (isPrivacyConsentNeeded) openModal(MODAL_TYPES.PRIVACY_CONCENT);
  }, [consents, openModal]);

  return null;
}
