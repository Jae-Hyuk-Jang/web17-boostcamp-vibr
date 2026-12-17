'use client';

import { useState } from 'react';
import Image from 'next/image';

import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { writeStorage } from '@/utils/storage';
import { getAuthErrorMessage } from '@/hooks/auth/client/authErrorMessage';
import { useTmpLogin } from '@/queries/auth';
import { MODAL_TYPES, useModalProps, useModalStore } from '@/stores/useModalStore';
import Button from '@/ui/Button';
import ModalShell from '@/ui/ModalShell';

export default function LoginModal() {
  const closeModal = useModalStore((s) => s.closeModal);
  const authError = useModalProps(MODAL_TYPES.LOGIN)?.authError;
  const errorMessage = authError ? getAuthErrorMessage(authError) : undefined;

  return (
    <ModalShell onClose={closeModal} title="로그인">
      <div className="px-10 py-20 flex flex-col gap-4">
        {errorMessage && <div className="text-sm font-bold text-error border border-error/40 bg-error/5 rounded-xl px-4 py-3">{errorMessage}</div>}
        <GoogleLoginButton />
        {process.env.NODE_ENV !== 'production' && <TmpLoginButtons />}
      </div>
    </ModalShell>
  );
}

function GoogleLoginButton() {
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleLogin = () => {
    if (isLoading) return;
    setIsLoading(true);
    window.location.assign('/auth/google');
  };

  return (
    <Button variant="secondary" size="lg" className="w-full" onClick={handleGoogleLogin} isLoading={isLoading} loadingText="Google로 이동 중…">
      <Image src="/Google.svg" alt="" width={24} height={24} className="shrink-0" />
      Google로 로그인
    </Button>
  );
}

// 개발용 시드 사용자 (apps/api SEED_USERS와 동일)
const DEV_USERS = [
  { id: '019be163-4b37-76ad-aeb3-6986a3489de6', label: '테스트 사용자 1' },
  { id: '019be163-4b3a-7619-a3cd-75302c5451e6', label: '테스트 사용자 2' },
] as const;

/** 개발 서버에서만 보이는 임시 로그인 */
function TmpLoginButtons() {
  const { mutate: login, isPending, isSuccess, variables: requestedUserId } = useTmpLogin();
  // 성공한 뒤에도 화면이 다시 열릴 때까지 버튼을 잠가 둔다. 실패하면 풀려 다시 누를 수 있다
  const isBusy = isPending || isSuccess;

  const handleTmpLogin = (userId: string) => {
    login(userId, {
      onSuccess: (appJwt) => {
        writeStorage('session', APP_ACCESS_TOKEN_STORAGE_KEY, appJwt);
        // Google 로그인과 동일하게 리로드로 인증 상태 재평가
        window.location.assign('/');
      },
    });
  };

  return (
    <div className="flex flex-col gap-2 border-t border-dashed border-primary/30 pt-4">
      <span className="text-xs font-bold text-gray-1">DEV 임시 로그인</span>
      {DEV_USERS.map((user) => (
        <Button
          key={user.id}
          variant="secondary"
          className="w-full"
          onClick={() => handleTmpLogin(user.id)}
          isLoading={isBusy && requestedUserId === user.id}
          loadingText="로그인 중…"
          disabled={isBusy}
        >
          {`${user.label}로 로그인`}
        </Button>
      ))}
    </div>
  );
}
