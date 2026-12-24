import { environmentManager, hashKey, MutationCache, QueryCache, QueryClient, type DefaultOptions } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { toast } from 'react-toastify';

import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { authKeys } from '@/services/cache/queryKeys';
import { MODAL_TYPES, useModalStore, usePlayerStore } from '@/stores';
import { readStorage, removeStorage } from '@/utils/storage';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** true면 실패해도 토스트를 띄우지 않는다(백그라운드 동기화처럼 사용자가 직접 하지 않은 요청) */
      silent?: boolean;
      /** 실패했을 때 보여 줄 문구. 없으면 기본 문구를 쓴다 */
      errorMessage?: string;
    };
  }
}

const DEFAULT_MUTATION_ERROR_MESSAGE = '요청 처리에 실패했습니다.';

const SESSION_EXPIRED_CODE = 'session_expired';
const AUTH_ME_HASH = hashKey(authKeys.me());

/**
 * 세션 만료. 로그인 사용자 조회(/user/me)가 401이면 토큰과 재생 큐를 비우고 로그인 창을 연다(열려 있던 모달은 로그인 창으로 바뀐다).
 * 다른 요청의 401은 부른 쪽이 다룬다. 요청 하나가 실패할 때마다 로그아웃되지 않게 하려는 것이다.
 * 보낸 토큰이 지금 토큰과 같을 때만 한다. 보낸 뒤에 다시 로그인했으면 새 로그인을 지우지 않는다.
 * 동시에 받는 같은 조회는 쿼리가 하나로 합쳐서 한 번만 처리된다.
 */
const handleSessionExpired = (error: unknown) => {
  if (!isAxiosError(error) || error.response?.status !== 401) return;
  const token = readStorage('session', APP_ACCESS_TOKEN_STORAGE_KEY);
  if (token === null || error.config?.headers.Authorization !== `Bearer ${token}`) return;

  removeStorage('session', APP_ACCESS_TOKEN_STORAGE_KEY);
  usePlayerStore.getState().clearQueue();
  useModalStore.getState().openModal(MODAL_TYPES.LOGIN, { authError: SESSION_EXPIRED_CODE });
};

/** 앱의 쿼리 기본값. 60초 동안은 같은 데이터를 다시 요청하지 않는다 */
export const APP_QUERY_DEFAULTS: DefaultOptions['queries'] = { staleTime: 60 * 1000 };

/**
 * 앱과 테스트가 같이 쓰는 QueryClient. 요청이 실패했을 때 앱 전체에 걸친 처리를 여기서 한 번만 한다.
 * - mutation 실패를 알린다. 문구는 각 mutation의 meta.errorMessage로 정한다(컴포넌트에서 따로 토스트를 띄우지 않는다).
 * - 로그인 사용자 조회가 401이면 세션 만료로 처리한다.
 */
export const createQueryClient = (queryDefaults: DefaultOptions['queries'] = APP_QUERY_DEFAULTS) =>
  new QueryClient({
    defaultOptions: { queries: queryDefaults },
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (query.queryHash === AUTH_ME_HASH) handleSessionExpired(error);
      },
    }),
    mutationCache: new MutationCache({
      onError: (_error, _variables, _context, mutation) => {
        const { meta } = mutation.options;
        if (meta?.silent) return;
        toast.error(meta?.errorMessage ?? DEFAULT_MUTATION_ERROR_MESSAGE);
      },
    }),
  });

let browserQueryClient: QueryClient | undefined;

/**
 * 브라우저에서는 하나를 계속 쓰고, 서버 렌더링에서는 요청마다 새로 만든다.
 * 모듈에 하나만 두면 서버에서 여러 사용자의 요청이 같은 캐시를 나눠 쓸 수 있다.
 */
export const getQueryClient = (): QueryClient => {
  if (environmentManager.isServer()) return createQueryClient();
  browserQueryClient ??= createQueryClient();
  return browserQueryClient;
};
