'use client';

import { PropsWithChildren } from 'react';
import { createPortal } from 'react-dom';
import { ErrorBoundary } from 'react-error-boundary';
import { X } from 'lucide-react';

import { PANEL_Z_INDEX } from '@/constants';
import { useSwipeToDismiss } from '@/hooks';
import Button from './Button';
import ErrorScreen from './ErrorScreen';

type MobileBottomSheetProps = PropsWithChildren<{
  isOpen: boolean;
  title: string;
  onClose: () => void;
  className?: string;
}>;

/**
 * 좁은 화면(lg 미만)에서 아래에서 올라오는 시트(모바일 검색, 게시글 상세의 댓글). 넓은 화면에서는 그리지 않는다.
 * 가운데 뜨는 대화상자는 ModalShell을 쓴다. 아래로 끌어내리거나 배경을 누르면 닫는다.
 * 내용에서 난 오류는 시트 안에서 보여 준다(데스크톱 드로어와 같다). 시트는 루트 레이아웃에 붙어 있어 app/error.tsx가 받지 못한다.
 */
export default function MobileBottomSheet({ isOpen, title, onClose, className, children }: MobileBottomSheetProps) {
  const { sheetRef, handleTouchStart, handleTouchMove, handleTouchEnd } = useSwipeToDismiss(onClose);

  if (!isOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`fixed inset-0 ${PANEL_Z_INDEX} flex items-end bg-primary/20 backdrop-blur-[2px] animate-fade-in lg:hidden`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={sheetRef}
        className={`flex w-full flex-col rounded-t-2xl border-x-2 border-t-2 border-primary bg-white animate-slide-up ${className ?? ''}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* 드래그 핸들 */}
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-3" />
        </div>

        {/* 타이틀 + 닫기 */}
        <div className="flex items-center px-6 py-3 border-b-2 border-primary/10 flex-shrink-0">
          <h2 className="text-xl font-black text-primary flex-1">{title}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="닫기">
            <X />
          </Button>
        </div>

        {/* 콘텐츠. 안에서 스크롤할 영역(댓글 목록 등)이 남은 높이를 채우도록 세로로 쌓는다 */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <ErrorBoundary fallbackRender={({ error, resetErrorBoundary }) => <ErrorScreen error={error} reset={resetErrorBoundary} />}>
            {children}
          </ErrorBoundary>
        </div>
      </section>
    </div>,
    document.body,
  );
}
