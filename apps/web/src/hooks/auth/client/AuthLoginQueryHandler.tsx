'use client';

import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useModalStore, MODAL_TYPES } from '@/stores/useModalStore';
import { APP_ACCESS_TOKEN_HASH_KEY, APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { writeStorage } from '@/utils/storage';

const QUERY_KEYS = {
  LOGIN: 'login',
  AUTH_ERROR: 'authError',
} as const;

export default function AuthLoginQueryHandler() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // 성공하면 토큰이 해시(#)로, 실패하면 이유가 쿼리(?)로 온다
    const appJwt = new URLSearchParams(window.location.hash.slice(1)).get(APP_ACCESS_TOKEN_HASH_KEY);

    if (appJwt) {
      writeStorage('session', APP_ACCESS_TOKEN_STORAGE_KEY, appJwt);
      // hash 재처리/상태 꼬임 방지를 위해 리로드로 인증 상태를 재평가
      window.location.assign('/');
      return;
    }

    const loginFlag = searchParams.get(QUERY_KEYS.LOGIN);
    if (loginFlag !== '1') return;

    const authError = searchParams.get(QUERY_KEYS.AUTH_ERROR) ?? undefined;

    // 이미 로그인 모달이 열려있으면 중복 오픈 방지. 이 순간의 값만 필요해 구독하지 않고 읽는다.
    const { isOpen, modalType, openModal } = useModalStore.getState();
    if (!(isOpen && modalType === MODAL_TYPES.LOGIN)) {
      openModal(MODAL_TYPES.LOGIN, { authError });
    }

    // 쿼리 제거 (반복 오픈 방지)
    router.replace(pathname);
  }, [pathname, router, searchParams]);

  return null;
}
