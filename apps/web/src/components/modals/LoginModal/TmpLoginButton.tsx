'use client';

import React from 'react';
import { useTmpLogin } from '@/queries/auth';
import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';

import Button from '@/components/ui/Button';

// DEV 전용 시드 유저 (apps/api SEED_USERS와 동일)
const DEV_USERS = [
  { id: '019be163-4b37-76ad-aeb3-6986a3489de6', label: '테스트 사용자 1' },
  { id: '019be163-4b3a-7619-a3cd-75302c5451e6', label: '테스트 사용자 2' },
] as const;

export const TmpLoginButton = () => {
  const { mutate: login, isPending, isSuccess, variables: requestedUserId } = useTmpLogin();
  // 성공한 뒤에도 화면이 다시 열릴 때까지 버튼을 잠가 둔다. 실패하면 풀려 다시 누를 수 있다
  const isBusy = isPending || isSuccess;

  const handleTmpLogin = (userId: string) => {
    login(userId, {
      onSuccess: (appJwt) => {
        sessionStorage.setItem(APP_ACCESS_TOKEN_STORAGE_KEY, appJwt);
        // Google 로그인과 동일하게 리로드로 인증 상태 재평가
        window.location.assign('/');
      },
    });
  };

  return (
    <div className="flex flex-col gap-2 border-t border-dashed border-primary/30 pt-4">
      <span className="text-xs font-bold text-secondary">DEV 임시 로그인</span>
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
};
