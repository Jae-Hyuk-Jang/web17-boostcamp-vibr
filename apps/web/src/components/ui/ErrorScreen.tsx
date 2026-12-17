'use client';

import { CircleAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { startTransition } from 'react';
import Button from './Button';

interface ErrorScreenProps {
  error: Error;
  /** 오류가 난 부분을 다시 그린다(app/error.tsx의 reset, react-error-boundary의 resetErrorBoundary) */
  reset: () => void;
  /** 자리만 정한다(예: 페이지 전체 높이) */
  className?: string;
}

/**
 * 렌더링 중 오류가 났을 때 보여 주는 화면. 페이지(app/error.tsx)와 사이드 드로어(Drawer)가 함께 쓴다.
 * 다시 시도는 서버에서 받은 화면도 새로 받고(router.refresh) 오류 상태를 비운다. reset만 하면 서버에서 난 오류는 그대로 다시 보인다.
 */
export default function ErrorScreen({ error, reset, className = '' }: ErrorScreenProps) {
  const router = useRouter();

  const handleRetry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  return (
    <div className={`flex flex-col items-center justify-center gap-4 overflow-hidden p-6 text-center ${className}`}>
      <CircleAlert className="text-gray-1" />
      <h2 className="text-lg font-bold text-error">오류가 발생했습니다</h2>
      <p className="text-sm text-gray-600">{error.message}</p>
      <Button className="mt-2" onClick={handleRetry}>
        다시 시도
      </Button>
    </div>
  );
}
