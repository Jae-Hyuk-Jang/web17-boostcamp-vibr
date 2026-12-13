'use client';

import React from 'react';
import { toast } from 'react-toastify';
import { useUpdateConsents } from '@/queries/privacy';
import { usePrivacyAgreements } from './usePrivacyAgreements';
import { AgreementItem } from './AgreeItem';
import { ConsentType } from '@repo/dto/values';
import { PRIVACY_POLICY_TEXT, TERMS_OF_SERVICE_TEXT } from '@/constants';

interface ConsentState {
  terms: boolean;
  privacy: boolean;
}

interface PrivacyConsentFormProps {
  /** 저장에 성공한 뒤 부를 것(모달 닫기 등). 저장한 값은 동의 내역 캐시에 들어간다 */
  onSuccess?: () => void;
  submitButtonText?: string;
  initialState?: ConsentState;
}

export const PrivacyConsentForm = ({ onSuccess, submitButtonText = '동의하고 시작하기', initialState }: PrivacyConsentFormProps) => {
  const { mutate: updateConsents, isPending: isLoading } = useUpdateConsents();
  const { agreements, handleCheck, handleAllCheck, isRequiredChecked } = usePrivacyAgreements(initialState);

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
      <div
        onClick={handleAllCheck}
        className="flex items-center justify-center gap-3 p-4 rounded-xl border-2 border-primary/20 bg-primary/5 cursor-pointer transition-all active:scale-[0.98]"
      >
        <div
          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${Object.values(agreements).every(Boolean) ? 'bg-primary border-primary' : 'bg-white border-gray-300'}`}
        >
          <div className="w-2 h-2 bg-white rounded-full" />
        </div>
        <span className="font-bold text-primary text-lg">약관 전체 동의</span>
      </div>

      {/* 개별 항목 섹션 */}
      <div className="flex flex-col gap-3">
        <AgreementItem label="[선택] 이용약관 동의" checked={agreements.terms} onChange={() => handleCheck('terms')} />
        <div className="h-32 overflow-y-auto bg-gray-50 p-3 rounded-lg text-[12px] whitespace-pre-line text-gray-400 border border-gray-200 leading-relaxed">
          {TERMS_OF_SERVICE_TEXT}
        </div>

        <AgreementItem label="[선택] 개인정보 수집 및 이용" checked={agreements.privacy} onChange={() => handleCheck('privacy')} />
        <div className="h-32 overflow-y-auto bg-gray-50 p-3 rounded-lg text-[12px] whitespace-pre-line text-gray-400 border border-gray-200 leading-relaxed">
          {PRIVACY_POLICY_TEXT}
        </div>

        <span className="text-xs mt-1">* 약관에 전체 동의하는 경우에만 개인화 추천 서비스가 제공됩니다.</span>
      </div>

      {/* 제출 버튼 */}
      <button
        onClick={handleSubmit}
        disabled={!isRequiredChecked || isLoading}
        className={`w-full py-4 rounded-xl font-black transition-all border-2  ${
          isRequiredChecked ? 'bg-primary border-primary text-white shadow-[4px_4px_0px_0px_#000000]' : 'bg-gray-100 text-gray-400 border-gray-300'
        }`}
      >
        {isLoading ? '로딩 중...' : submitButtonText}
      </button>
    </div>
  );
};
