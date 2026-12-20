'use client';

import type { PropsWithChildren } from 'react';
import { Drawer } from '@base-ui/react/drawer';
import { ErrorBoundary } from 'react-error-boundary';
import { X } from 'lucide-react';

import { PANEL_Z_INDEX } from '@/constants';
import { dismissWith, useCloseOnBackOrEscape } from '@/hooks/useCloseOnBackOrEscape';
import useIsMobile from '@/hooks/useIsMobile';
import Button from './Button';
import ErrorScreen from './ErrorScreen';
import styles from './MobileBottomSheet.module.css';

type MobileBottomSheetProps = PropsWithChildren<{
  isOpen: boolean;
  title: string;
  onClose: () => void;
  className?: string;
}>;

/**
 * 좁은 화면(lg 미만)에서 아래에서 올라오는 시트(모바일 검색, 게시글 상세의 댓글). 창이 넓어지면 그리지 않는다.
 * 가운데 뜨는 대화상자는 ModalShell을 쓴다. 아래로 끌어내리거나 배경을 누르면 닫힌다. 안의 목록을 스크롤하는 것과는 Base UI가 구분한다.
 * 내용에서 난 오류는 시트 안에서 보여 준다(데스크톱 드로어와 같다). 시트는 루트 레이아웃에 붙어 있어 app/error.tsx가 받지 못한다.
 */
export default function MobileBottomSheet({ isOpen, title, onClose, className, children }: MobileBottomSheetProps) {
  const isMobile = useIsMobile();
  const isShown = isOpen && isMobile;
  useCloseOnBackOrEscape({ isOpen: isShown, onClose });

  return (
    <Drawer.Root open={isShown} onOpenChange={dismissWith(onClose)} swipeDirection="down">
      <Drawer.Portal>
        <Drawer.Backdrop className={styles.backdrop} style={{ zIndex: PANEL_Z_INDEX }} />
        <Drawer.Viewport className={styles.viewport} style={{ zIndex: PANEL_Z_INDEX }}>
          <Drawer.Popup className={className ? `${styles.popup} ${className}` : styles.popup}>
            {/* 드래그 핸들 */}
            <div className={styles.dragArea}>
              <div className={styles.dragBar} />
            </div>

            {/* 타이틀 + 닫기 */}
            <div className={styles.header}>
              <Drawer.Title className={styles.title}>{title}</Drawer.Title>
              <Button variant="ghost" size="icon" onClick={onClose} aria-label="닫기">
                <X />
              </Button>
            </div>

            <Drawer.Content className={styles.content}>
              <ErrorBoundary FallbackComponent={ErrorScreen}>{children}</ErrorBoundary>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
