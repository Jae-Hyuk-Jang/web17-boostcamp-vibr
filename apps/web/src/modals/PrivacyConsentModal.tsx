'use client';

import { PrivacyConsentForm } from '@/components/privacy-consent';
import { useModalStore } from '@/stores/useModalStore';
import ModalShell from '@/ui/ModalShell';
import styles from './PrivacyConsentModal.module.css';

export default function PrivacyConsentModal() {
  const closeModal = useModalStore((s) => s.closeModal);

  return (
    <ModalShell onClose={closeModal} closeOnBackdrop={false} title="약관 동의" size="md">
      <div className={styles.body}>
        <PrivacyConsentForm onSuccess={closeModal} />
      </div>
    </ModalShell>
  );
}
