'use client';

import { ConsentType } from '@repo/dto/values';
import type { ConsentItemDto } from '@repo/dto';
import { useRecentConsents } from '@/queries/privacy';
import { PrivacyConsentForm } from '../modals/PrivacyConsentModal';
import LoadingSpinner from '../ui/LoadingSpinner';
import Button from '@/components/ui/Button';

interface ConsentState {
  terms: boolean;
  privacy: boolean;
}

const toConsentState = (items: ConsentItemDto[]) =>
  items.reduce<ConsentState>(
    (acc, { type, agreed }) => {
      if (type === ConsentType.TERMS_OF_SERVICE) acc.terms = agreed;
      if (type === ConsentType.PRIVACY_POLICY) acc.privacy = agreed;
      return acc;
    },
    { terms: false, privacy: false },
  );

export default function PrivacyConsentView() {
  // 저장한 뒤의 기준값도 이 캐시에서 온다(저장 훅이 캐시를 고친다). 화면 상태로 복사해 두지 않는다
  const { data: consents, isLoading, refetch } = useRecentConsents();

  if (isLoading) return <LoadingSpinner />;

  // 지금 동의 상태를 모르는 채로 폼을 보여 주면, 받지 못한 값을 기준으로 바꾸게 된다
  if (!consents) {
    return (
      <div className="mx-auto px-8 py-14 max-w-4xl flex flex-col items-center text-gray-400">
        <p className="font-bold text-sm">동의 정보를 불러오는 데 실패했습니다.</p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => void refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto px-8 py-14 max-w-4xl">
      <h1 className="mb-12 text-2xl font-semibold text-center">서비스 이용 약관 확인 및 철회</h1>
      <PrivacyConsentForm submitButtonText="동의 변경하기" initialState={toConsentState(consents)} />
    </div>
  );
}
