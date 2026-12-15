'use client';

import { createPortal } from 'react-dom';
import Button from './Button';
import ModalShell from './ModalShell';

type Props = {
  open: boolean;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * 모달이 열려 있지 않은 화면(보관함 목록, 알림)에서 한 번 더 묻는 확인창. 모달 안에서는 쓰지 않는다(모달은 한 번에 하나).
 * 목록 항목 안에서 그려도 화면 전체를 덮도록 body에 그린다(항목의 transform이 fixed의 기준을 바꾼다).
 */
export default function ConfirmOverlay({
  open,
  title = '삭제할까요?',
  description,
  confirmLabel = '삭제',
  cancelLabel = '취소',
  onConfirm,
  onCancel,
}: Props) {
  if (!open) return null;

  return createPortal(
    <ModalShell onClose={onCancel} ariaLabel={title} size="xs">
      <div className="p-5">
        <div className="text-sm font-black text-primary">{title}</div>
        {description && <div className="text-xs text-gray-500 mt-1">{description}</div>}

        <div className="flex gap-2 mt-4">
          <Button variant="secondary" className="flex-1 rounded-md py-1.5 text-sm hover:bg-gray-50" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant="danger" className="flex-1 rounded-md border-0 py-1.5 text-sm hover:opacity-90" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </ModalShell>,
    document.body,
  );
}
