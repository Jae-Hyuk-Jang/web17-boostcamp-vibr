'use client';

import React from 'react';
import { MODAL_TYPES, useModalProps, useModalStore } from '@/stores/useModalStore';
import { getAuthErrorMessage } from '@/hooks/auth/client/authErrorMessage';
import { GoogleLoginButton } from './GoogleLoginButton';
import { TmpLoginButton } from './TmpLoginButton';
import ModalShell from '@/components/ui/ModalShell';

export const LoginModal = () => {
  const closeModal = useModalStore((s) => s.closeModal);
  const authError = useModalProps(MODAL_TYPES.LOGIN)?.authError;
  const errorMessage = authError ? getAuthErrorMessage(authError) : undefined;

  return (
    <ModalShell onClose={closeModal} title="로그인">
      <div className="px-10 py-20 flex flex-col gap-4">
        {errorMessage && (
          <div className="text-sm font-bold text-secondary border border-secondary/40 bg-secondary/5 rounded-xl px-4 py-3">{errorMessage}</div>
        )}
        <GoogleLoginButton />
        {process.env.NODE_ENV !== 'production' && <TmpLoginButton />}
      </div>
    </ModalShell>
  );
};
