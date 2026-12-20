'use client';

import { PrivacyConsentForm } from '@/components/privacy-consent';
import { useModalStore } from '@/stores/useModalStore';
import ModalShell from '@/ui/ModalShell';

export default function PrivacyConsentModal() {
  const closeModal = useModalStore((s) => s.closeModal);

  return (
    <ModalShell onClose={closeModal} closeOnBackdrop={false} title="약관 동의" size="md">
      <div className="px-6 py-8 overflow-y-auto">
        <PrivacyConsentForm onSuccess={closeModal} />
      </div>
    </ModalShell>
  );
}
