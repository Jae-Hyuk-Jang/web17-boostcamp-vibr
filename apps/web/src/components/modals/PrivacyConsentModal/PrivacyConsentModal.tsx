'use client';

import ModalShell from '@/components/ui/ModalShell';
import { useModalStore } from '@/stores/useModalStore';
import { PrivacyConsentForm } from './PrivacyConsentForm';

export const PrivacyConsentModal = () => {
  const closeModal = useModalStore((s) => s.closeModal);

  return (
    <ModalShell onClose={closeModal} closeOnBackdrop={false} title="약관 동의" size="md">
      <div className="px-6 py-8 overflow-y-auto">
        <PrivacyConsentForm onSuccess={closeModal} />
      </div>
    </ModalShell>
  );
};
