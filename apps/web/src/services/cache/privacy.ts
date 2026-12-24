'use client';

import { useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import type { ConsentItemDto, GetRecentConsentListDto } from '@repo/dto';
import { getRecentConsents, updatePrivacyConsent } from '@/services/api/internal/privacy';
import { invalidationTargets, privacyKeys } from '@/services/cache/queryKeys';
import { invalidateTargets } from '@/services/cache/invalidateTargets';

/**
 * 약관 동의를 읽고 바꾸는 훅. 로그인 직후 동의를 받을지 정하는 곳(PrivacyConsentGate)과 설정의 약관 화면이
 * 같은 동의 내역 캐시를 본다. 실패 알림은 공용 오류 처리(queryClient.ts)가 meta.errorMessage로 한 번 띄운다.
 */

/** 약관별 가장 최근 동의 내역. 한 번도 답한 적이 없는 약관은 들어 있지 않다(둘 다 없으면 빈 배열) */
export const useRecentConsents = (enabled = true): UseQueryResult<ConsentItemDto[]> =>
  useQuery({
    queryKey: privacyKeys.recentConsents(),
    queryFn: getRecentConsents,
    enabled,
    select: (res) => res.items,
  });

/** 캐시의 동의 내역에서, 이번에 저장한 약관의 값만 바꾼다 */
const mergeConsents = (prev: ConsentItemDto[], saved: ConsentItemDto[]) => [
  ...prev.filter((item) => !saved.some((savedItem) => savedItem.type === item.type)),
  ...saved,
];

/**
 * 약관 동의 저장. 서버는 저장한 값을 돌려주지 않으므로, 성공하면 보낸 값을 동의 내역 캐시에 넣고
 * 서버 값으로 다시 맞춘다. 낙관적 업데이트는 쓰지 않는다.
 */
export const useUpdateConsents = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (items: ConsentItemDto[]) => updatePrivacyConsent({ items }),
    meta: { errorMessage: '동의 실패, 다시 시도해주세요' },
    onSuccess: (_data, items) => {
      queryClient.setQueryData<GetRecentConsentListDto>(privacyKeys.recentConsents(), (prev) => ({
        items: mergeConsents(prev?.items ?? [], items),
      }));
      void invalidateTargets(queryClient, invalidationTargets.consentChanged());
    },
  });
};
