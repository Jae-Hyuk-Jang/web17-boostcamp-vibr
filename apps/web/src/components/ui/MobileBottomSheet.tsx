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
        <Drawer.Backdrop
          className={`fixed inset-0 ${PANEL_Z_INDEX} bg-primary/20 opacity-[calc(1-var(--drawer-swipe-progress))] backdrop-blur-[2px] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0`}
        />
        <Drawer.Viewport className={`fixed inset-0 ${PANEL_Z_INDEX} flex items-end`}>
          <Drawer.Popup
            className={`flex w-full transform-[translateY(var(--drawer-swipe-movement-y))] flex-col rounded-t-2xl border-x-2 border-t-2 border-primary bg-white outline-none transition-transform duration-300 ease-out data-ending-style:transform-[translateY(100%)] data-starting-style:transform-[translateY(100%)] data-swiping:select-none data-swiping:duration-0 ${className ?? ''}`}
          >
            {/* 드래그 핸들 */}
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-gray-3" />
            </div>

            {/* 타이틀 + 닫기 */}
            <div className="flex items-center px-6 py-3 border-b-2 border-primary/10 flex-shrink-0">
              <Drawer.Title className="text-xl font-black text-primary flex-1">{title}</Drawer.Title>
              <Button variant="ghost" size="icon" onClick={onClose} aria-label="닫기">
                <X />
              </Button>
            </div>

            {/* 콘텐츠. 안에서 스크롤할 영역(댓글 목록 등)이 남은 높이를 채우도록 세로로 쌓는다 */}
            <Drawer.Content className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              <ErrorBoundary fallbackRender={({ error, resetErrorBoundary }) => <ErrorScreen error={error} reset={resetErrorBoundary} />}>
                {children}
              </ErrorBoundary>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
