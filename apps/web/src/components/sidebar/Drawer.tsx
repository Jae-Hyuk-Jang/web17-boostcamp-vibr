'use client';

import { PropsWithChildren, Suspense, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import ErrorScreen from '@/ui/ErrorScreen';
import LoadingSpinner from '@/ui/LoadingSpinner';
import ResizeHandle from '@/ui/ResizeHandle';
import styles from './Drawer.module.css';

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
}>;

export default function Drawer({ isOpen, isSidebarExpanded, title, width, isResizing, onResizePointerDown, children }: DrawerProps) {
  // 처음 열 때부터 내용을 그리고, 닫아도 남겨 둔다(검색어가 유지된다). 처음부터 그리면 서버가 그린 화면과 어긋난다:
  // Suspense 안의 하이드레이션은 늦게 끝나서, 그 사이 로그인 정보와 알림이 도착하면 다른 내용이 된다
  const [hasOpened, setHasOpened] = useState(isOpen);
  if (isOpen && !hasOpened) setHasOpened(true);

  return (
    <div
      // 닫혀 있을 때 화면 밖의 버튼으로 Tab이 가지 않게 한다
      inert={!isOpen}
      style={{ width }}
      className={styles.drawer}
      data-open={isOpen}
      data-sidebar-expanded={isSidebarExpanded}
      data-resizing={isResizing}
    >
      {title && (
        <div className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
        </div>
      )}
      <ErrorBoundary FallbackComponent={ErrorScreen}>{hasOpened && <Suspense fallback={<LoadingSpinner />}>{children}</Suspense>}</ErrorBoundary>

      <ResizeHandle side="right" onPointerDown={onResizePointerDown} isDragging={isResizing} />
    </div>
  );
}
