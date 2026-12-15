'use client';

import type { ReactNode } from 'react';
import { X } from 'lucide-react';

import { MODAL_Z_INDEX } from '@/constants';

/** 패널 너비. 높이는 내용만큼이고, 화면 높이의 85%를 넘으면 패널 안에서 스크롤한다 */
const SIZE_CLASS = {
  /** 확인창 */
  xs: 'max-w-xs',
  /** 로그인, 목록(플레이리스트 선택, 팔로워, 좋아요) */
  sm: 'max-w-md',
  /** 약관 동의, 플레이리스트 상세 */
  md: 'max-w-lg',
  /** 글쓰기 */
  lg: 'max-w-2xl',
  /** 게시글 상세. 사진과 댓글을 나란히 놓으므로 높이를 고정한다 */
  xl: 'max-w-5xl h-[85dvh]',
} as const;

export type ModalSize = keyof typeof SIZE_CLASS;

export interface ModalShellProps {
  onClose: () => void;
  /** 주면 패널 맨 위에 제목과 닫기 버튼을 그리고, 대화상자의 이름으로도 쓴다 */
  title?: string;
  /** 제목줄 없이 그리는 모달(플레이리스트 상세, 게시글 상세, 확인창)의 이름. 스크린리더가 읽는다 */
  ariaLabel?: string;
  size?: ModalSize;
  /** 배경을 눌러 닫을지. 입력을 잃으면 안 되는 모달(글쓰기, 약관 동의)은 끈다 */
  closeOnBackdrop?: boolean;
  /** 넓은 화면(lg 이상)에서만 그린다. 좁은 화면에서는 같은 모달을 아래 시트로 따로 그린다(게시글 상세) */
  isDesktopOnly?: boolean;
  children: ReactNode;
}

/**
 * 화면 위에 뜨는 대화상자의 겉모양(배경, 패널, 제목줄, 크기, 층)을 한 곳에서 정한다.
 * 모달은 제목, 크기, 배경을 눌러 닫을지, 내용만 넘긴다.
 */
export default function ModalShell({
  onClose,
  title,
  ariaLabel,
  size = 'sm',
  closeOnBackdrop = true,
  isDesktopOnly = false,
  children,
}: ModalShellProps) {
  const backdropClassName = [
    'fixed inset-0 items-center justify-center bg-primary/40 p-4 backdrop-blur-sm animate-fade-in',
    MODAL_Z_INDEX,
    isDesktopOnly ? 'hidden lg:flex' : 'flex',
  ].join(' ');

  const panelClassName = [
    'relative flex w-full max-h-[85dvh] flex-col overflow-hidden rounded-3xl border-2 border-primary bg-white',
    'shadow-[8px_8px_0px_0px_var(--color-primary)] animate-scale-up',
    SIZE_CLASS[size],
  ].join(' ');

  return (
    <div
      className={backdropClassName}
      role="dialog"
      aria-modal="true"
      aria-label={title ?? ariaLabel}
      onMouseDown={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onClose();
      }}
    >
      <div className={panelClassName}>
        {title && (
          <div className="flex shrink-0 items-center justify-between border-b-2 border-primary px-6 py-4">
            <h2 className="text-xl font-black text-primary">{title}</h2>
            <button type="button" onClick={onClose} aria-label="닫기" className="group rounded-full p-1 transition-colors hover:bg-gray-4">
              <X className="h-6 w-6 text-primary transition-colors group-hover:text-accent-pink" />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
