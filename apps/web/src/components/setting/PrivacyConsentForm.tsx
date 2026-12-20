'use client';

import { useState } from 'react';
import { toast } from 'react-toastify';
import { useUpdateConsents } from '@/services/cache/privacy';
import { ConsentType } from '@repo/dto/values';
import type { ConsentItemDto } from '@repo/dto';
import { PRIVACY_POLICY_TEXT, TERMS_OF_SERVICE_TEXT } from '@/constants';
import Button from '@/ui/Button';
import Checkbox from '@/ui/Checkbox';

interface ConsentState {
  terms: boolean;
  privacy: boolean;
}

const NOTHING_AGREED: ConsentState = { terms: false, privacy: false };

/** 서버의 동의 내역을 폼의 체크 상태로 바꾼다. 내역에 없는 항목은 동의하지 않은 것이다 */
const toConsentState = (items: ConsentItemDto[]) =>
  items.reduce<ConsentState>(
    (acc, { type, agreed }) => {
      if (type === ConsentType.TERMS_OF_SERVICE) acc.terms = agreed;
      if (type === ConsentType.PRIVACY_POLICY) acc.privacy = agreed;
      return acc;
    },
    { ...NOTHING_AGREED },
  );

const TERMS = [
  { key: 'terms', label: '[선택] 이용약관 동의', text: TERMS_OF_SERVICE_TEXT },
  { key: 'privacy', label: '[선택] 개인정보 수집 및 이용', text: PRIVACY_POLICY_TEXT },
] as const;

interface PrivacyConsentFormProps {
  /** 저장에 성공한 뒤 부를 것(모달 닫기 등). 저장한 값은 동의 내역 캐시에 들어간다 */
  onSuccess?: () => void;
  submitButtonText?: string;
  /** 지금 동의 내역. 없으면(처음 동의) 아무것도 동의하지 않은 상태로 시작한다 */
  initialConsents?: ConsentItemDto[];
}

/** 약관 동의 폼. 처음 동의를 받는 모달과 설정의 동의 변경 화면이 함께 쓴다 */
export default function PrivacyConsentForm({ onSuccess, submitButtonText = '동의하고 시작하기', initialConsents }: PrivacyConsentFormProps) {
  // 저장하면 동의 내역 캐시가 바뀌고, 바뀐 내역이 다시 기준값이 된다
  const initialState = initialConsents ? toConsentState(initialConsents) : NOTHING_AGREED;
  const { mutate: updateConsents, isPending: isLoading } = useUpdateConsents();
  const [agreements, setAgreements] = useState(initialState);
  const isAllAgreed = agreements.terms && agreements.privacy;
  const isChanged = agreements.terms !== initialState.terms || agreements.privacy !== initialState.privacy;

  // 실패 알림은 공용 오류 처리가 띄운다
  const handleSubmit = () => {
    if (isLoading) return;

    updateConsents(
      [
        { type: ConsentType.TERMS_OF_SERVICE, agreed: agreements.terms },
        { type: ConsentType.PRIVACY_POLICY, agreed: agreements.privacy },
      ],
      {
        onSuccess: () => {
          toast.success('동의 여부가 업데이트 되었습니다.');
          onSuccess?.();
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 전체 동의 섹션 */}
      <div className="flex justify-center rounded-xl border-2 border-primary/20 bg-primary/5 p-4">
        <Checkbox checked={isAllAgreed} onChange={() => setAgreements({ terms: !isAllAgreed, privacy: !isAllAgreed })}>
          <span className="text-lg font-bold text-primary">약관 전체 동의</span>
        </Checkbox>
      </div>

      {/* 개별 항목 섹션 */}
      <div className="flex flex-col gap-5">
        {TERMS.map(({ key, label, text }) => (
          <div key={key} className="flex flex-col gap-2">
            <Checkbox checked={agreements[key]} onChange={() => setAgreements((prev) => ({ ...prev, [key]: !prev[key] }))}>
              <span className="text-sm text-primary">{label}</span>
            </Checkbox>
            <div className="h-32 overflow-y-auto whitespace-pre-line rounded-lg border border-gray-200 bg-gray-50 p-3 text-[12px] leading-relaxed text-gray-500">
              {text}
            </div>
          </div>
        ))}

        <span className="text-xs">* 약관에 전체 동의하는 경우에만 개인화 추천 서비스가 제공됩니다.</span>
      </div>

      {/* 제출 버튼 */}
      <Button size="lg" className="w-full" onClick={handleSubmit} disabled={!isChanged} isLoading={isLoading}>
        {submitButtonText}
      </Button>
    </div>
  );
}
