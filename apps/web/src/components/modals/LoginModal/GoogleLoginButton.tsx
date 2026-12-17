'use client';

import React, { useState } from 'react';
import Image from 'next/image';

import Button from '@/components/ui/Button';

const GOOGLE_AUTH_START_PATH = '/auth/google';

export const GoogleLoginButton = () => {
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleLogin = () => {
    if (isLoading) return;
    setIsLoading(true);
    window.location.assign(GOOGLE_AUTH_START_PATH);
  };

  return (
    <Button variant="secondary" size="lg" className="w-full" onClick={handleGoogleLogin} isLoading={isLoading} loadingText="Google로 이동 중…">
      <Image src="/Google.svg" alt="" width={24} height={24} className="shrink-0" />
      Google로 로그인
    </Button>
  );
};
