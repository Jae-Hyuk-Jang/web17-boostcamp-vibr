'use client';

import { queryOptions, useMutation, useQuery } from '@tanstack/react-query';
import { authMe, tmpLogin } from '@/services/api/internal/auth';
import { authKeys } from '@/services/cache/queryKeys';

// staleTime을 두지 않으면(기본값 0) 게시글 상세를 열 때마다(댓글 입력이 로그인 정보를 읽는다), 혹은 여러 컴포넌트가
// useAuthMe()를 마운트할 때마다 쿼리 옵저버가 새로 재요청한다 — 이미 캐시된 값을 히트하게 하려면 필요.
const AUTH_ME_STALE_TIME_MS = 5 * 60 * 1000;

/** 로그인한 사용자(/user/me) 조회. 받는 중인 요청을 기다릴 때(useRequireLogin)도 같은 옵션을 쓴다 */
export const authMeQueryOptions = queryOptions({
  queryKey: authKeys.me(),
  queryFn: authMe,
  retry: false,
  staleTime: AUTH_ME_STALE_TIME_MS,
});

/** 로그인한 사용자(/user/me). 로그인 여부만 필요하면 hooks/useAuthMe의 useAuthMe를 쓴다 */
export const useAuthMeQuery = (enabled: boolean = true) => useQuery({ ...authMeQueryOptions, enabled });

/**
 * 개발용 임시 로그인. 시드 사용자의 토큰을 받아 온다.
 * 받은 토큰을 저장하고 화면을 다시 여는 것은 부르는 쪽(로그인 버튼)이 한다(Google 로그인과 같은 흐름).
 */
export const useTmpLogin = () =>
  useMutation({
    mutationFn: (userId: string) => tmpLogin(userId),
    meta: { errorMessage: '임시 로그인에 실패했습니다.' },
  });
