'use client';

import { useState } from 'react';
import Image from 'next/image';

import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { writeStorage } from '@/utils/storage';
import { useTmpLogin } from '@/services/cache/auth';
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

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  // Google 로그인 콜백(app/auth/google/callback)이 넘기는 이유
  missing_verifier: '로그인 세션이 만료됐어요. 다시 시도해주세요.',
  missing_state_cookie: '로그인 세션이 만료됐어요. 다시 시도해주세요.',
  missing_state_query: '로그인 요청 정보가 누락됐어요. 다시 시도해주세요.',
  state_mismatch: '로그인 세션이 만료됐어요. 다시 시도해주세요.',
  no_authorization_code: '로그인 인증 코드가 누락됐어요. 다시 시도해주세요.',
  token_exchange_failed: '로그인 처리 중 오류가 발생했어요. 다시 시도해주세요.',
  google_error_access_denied: 'Google 로그인 권한이 거부되었어요.',
  // 로그인 중에 토큰이 만료되거나 거부됐다(services/api/internal/client.ts)
  session_expired: '로그인이 만료됐어요. 다시 로그인해주세요.',
};

/** 로그인 실패 이유(코드)를 문장으로 바꾼다 */
function getAuthErrorMessage(authError: string) {
  const key = authError.trim();
  if (AUTH_ERROR_MESSAGES[key]) return AUTH_ERROR_MESSAGES[key];
  if (key.startsWith('google_error_')) return 'Google 로그인에 실패했어요.';
  return '로그인에 실패했어요. 잠시 후 다시 시도해주세요.';
}
