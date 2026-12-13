import { environmentManager, MutationCache, QueryClient, type DefaultOptions } from '@tanstack/react-query';
import { toast } from 'react-toastify';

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

/** 앱의 쿼리 기본값. 60초 동안은 같은 데이터를 다시 요청하지 않는다 */
export const APP_QUERY_DEFAULTS: DefaultOptions['queries'] = { staleTime: 60 * 1000 };

/**
 * 앱과 테스트가 같이 쓰는 QueryClient. mutation 실패는 여기서 한 번만 알리고,
 * 문구는 각 mutation의 meta.errorMessage로 정한다(컴포넌트에서 따로 토스트를 띄우지 않는다).
 */
export const createQueryClient = (queryDefaults: DefaultOptions['queries'] = APP_QUERY_DEFAULTS) =>
  new QueryClient({
    defaultOptions: { queries: queryDefaults },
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
