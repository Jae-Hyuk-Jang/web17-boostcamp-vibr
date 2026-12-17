'use client';

import { useRef, type ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';

import { MODAL_Z_INDEX } from '@/constants';
import { dismissWith, useCloseOnBackOrEscape } from '@/hooks/useCloseOnBackOrEscape';
import Button from './Button';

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
  children: ReactNode;
}

/**
 * 화면 위에 뜨는 대화상자의 겉모양(배경, 패널, 제목줄, 크기, 층)을 한 곳에서 정한다.
 * 모달은 제목, 크기, 배경을 눌러 닫을지, 내용만 넘긴다. 그리는 동안 열려 있고, 닫으면 쓰는 쪽이 그리지 않는다.
 * 포커스를 안에 가두고 닫을 때 돌려주는 일은 Base UI가, 뒤로가기와 Escape는 useCloseOnBackOrEscape가 맡는다.
 */
export default function ModalShell({ onClose, title, ariaLabel, size = 'sm', closeOnBackdrop = true, children }: ModalShellProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useCloseOnBackOrEscape({ isOpen: true, onClose });

  return (
    <Dialog.Root open onOpenChange={dismissWith(onClose)} disablePointerDismissal={!closeOnBackdrop}>
      <Dialog.Portal>
        {/* forceRender: 알림 화면 안에서 연 확인창처럼 다른 대화상자 안에서 열려도 배경을 그린다 */}
        <Dialog.Backdrop forceRender className={`fixed inset-0 bg-primary/40 backdrop-blur-sm animate-fade-in ${MODAL_Z_INDEX}`} />
        {/* 다른 곳에 그려도 React의 클릭은 감싼 항목으로 올라가므로 막는다(게시글 카드는 눌리면 상세를 연다) */}
        <Dialog.Viewport className={`fixed inset-0 flex items-center justify-center p-4 ${MODAL_Z_INDEX}`} onClick={(e) => e.stopPropagation()}>
          <Dialog.Popup
            ref={panelRef}
            // 첫 버튼이 닫기라서, 열자마자 Enter를 눌러 닫히지 않게 패널에 포커스를 둔다. 안에 autoFocus가 있으면 그것이 우선이다
            initialFocus={panelRef}
            aria-label={title ? undefined : ariaLabel}
            className={[
              'relative flex w-full max-h-[85dvh] flex-col overflow-hidden rounded-3xl border-2 border-primary bg-white outline-none',
              'shadow-[8px_8px_0px_0px_var(--color-primary)] animate-scale-up',
              SIZE_CLASS[size],
            ].join(' ')}
          >
            {title && (
              <div className="flex shrink-0 items-center justify-between border-b-2 border-primary px-6 py-4">
                <Dialog.Title className="text-xl font-black text-primary">{title}</Dialog.Title>
                <Button variant="ghost" size="icon" onClick={onClose} aria-label="닫기">
                  <X />
                </Button>
              </div>
            )}
            {children}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
