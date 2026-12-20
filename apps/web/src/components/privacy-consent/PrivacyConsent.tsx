'use client';

import { useRecentConsents } from '@/services/cache/privacy';
import PrivacyConsentForm from './PrivacyConsentForm';
import LoadingSpinner from '@/ui/LoadingSpinner';
import StateMessage from '@/ui/StateMessage';
import styles from './PrivacyConsent.module.css';

export default function PrivacyConsent() {
  // 저장한 뒤의 기준값도 이 캐시에서 온다(저장 훅이 캐시를 고친다). 화면 상태로 복사해 두지 않는다
  const { data: consents, isLoading, refetch } = useRecentConsents();

  if (isLoading) return <LoadingSpinner />;

  // 지금 동의 상태를 모르는 채로 폼을 보여 주면, 받지 못한 값을 기준으로 바꾸게 된다
  if (!consents) return <StateMessage size="lg" title="동의 정보를 불러오는 데 실패했습니다." onRetry={() => void refetch()} />;

  return (
    <div className={styles.consent}>
      <h1 className={styles.title}>서비스 이용 약관 확인 및 철회</h1>
      <PrivacyConsentForm submitButtonText="동의 변경하기" initialConsents={consents} />
    </div>
  );
}
