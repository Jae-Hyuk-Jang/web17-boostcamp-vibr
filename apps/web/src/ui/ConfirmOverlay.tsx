'use client';

import Button from './Button';
import ModalShell from './ModalShell';
import styles from './ConfirmOverlay.module.css';

type Props = {
  open: boolean;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** 모달이 열려 있지 않은 화면(보관함 목록, 알림)에서 한 번 더 묻는 확인창. 모달 안에서는 쓰지 않는다(모달은 한 번에 하나). */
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

  return (
    <ModalShell onClose={onCancel} ariaLabel={title} size="xs">
      <div className={styles.body}>
        <div className={styles.title}>{title}</div>
        {description && <div className={styles.description}>{description}</div>}

        <div className={styles.actions}>
          <Button variant="secondary" size="sm" className={styles.action} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant="danger" size="sm" className={styles.action} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </ModalShell>
  );
}
