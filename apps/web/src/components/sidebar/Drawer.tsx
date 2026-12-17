'use client';

import { PropsWithChildren, ReactNode, Suspense, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import ErrorScreen from '@/components/ui/ErrorScreen';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { ResizeHandle } from '@/components/layout';
import { DRAWER_LEFT_EXPANDED, DRAWER_LEFT_SHRINKED } from '@/constants';

type DrawerProps = PropsWithChildren<{
  isOpen: boolean;
  isSidebarExpanded: boolean;
  title?: string;

  /** 드로어 너비(px) */
  width: number;
  /** 리사이즈 드래그 중 여부 (드래그 중엔 너비 트랜지션 비활성화) */
  isResizing: boolean;
  /** 리사이즈 핸들 pointerdown 핸들러 */
  onResizePointerDown: (e: React.PointerEvent) => void;

  /** Suspense fallback (옵션) */
  loadingFallback?: ReactNode;
}>;

export default function Drawer({
  isOpen,
  isSidebarExpanded,
  title,
  width,
  isResizing,
  onResizePointerDown,
  children,
  loadingFallback = <LoadingSpinner />,
}: DrawerProps) {
  // 처음 열 때부터 내용을 그리고, 닫아도 남겨 둔다(검색어가 유지된다). 처음부터 그리면 서버가 그린 화면과 어긋난다:
  // Suspense 안의 하이드레이션은 늦게 끝나서, 그 사이 로그인 정보와 알림이 도착하면 다른 내용이 된다
  const [hasOpened, setHasOpened] = useState(isOpen);
  if (isOpen && !hasOpened) setHasOpened(true);

  return (
    <div
      // 닫혀 있을 때 화면 밖의 버튼으로 Tab이 가지 않게 한다
      inert={!isOpen}
      style={{ width }}
      className={`
        absolute top-0 ${isSidebarExpanded ? DRAWER_LEFT_EXPANDED : DRAWER_LEFT_SHRINKED} h-full bg-white border-r-2 border-primary z-30
        ${isResizing ? 'transition-none' : 'transition-all duration-300 ease-in-out'} shadow-[8px_0px_20px_rgba(0,0,0,0.05)]
        ${isOpen ? 'translate-x-0' : '-translate-x-full opacity-0 pointer-events-none'}
      `}
    >
      {title && (
        // 높이를 중앙 Header(h-16)와 맞춰 하단 구분선 위치를 정렬 (폰트 크기는 유지)
        <div className="px-6 h-16 flex items-center border-b-2 border-primary flex-shrink-0">
          <h2 className="text-xl font-black text-primary">{title}</h2>
        </div>
      )}
      <ErrorBoundary fallbackRender={({ error, resetErrorBoundary }) => <ErrorScreen error={error} reset={resetErrorBoundary} />}>
        {hasOpened && <Suspense fallback={loadingFallback}>{children}</Suspense>}
      </ErrorBoundary>

      <ResizeHandle side="right" onPointerDown={onResizePointerDown} isDragging={isResizing} />
    </div>
  );
}
