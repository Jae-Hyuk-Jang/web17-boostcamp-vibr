import type { ReactNode } from 'react';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { APP_QUERY_DEFAULTS, createQueryClient } from '@/services/cache/queryClient';

/** 앱과 같은 QueryClient(쿼리 기본값, 공용 오류 토스트 포함)에서 재시도와 캐시 만료만 끈 테스트용 */
export const createTestQueryClient = () => createQueryClient({ ...APP_QUERY_DEFAULTS, retry: false, gcTime: Infinity });

export const createQueryClientWrapper = (queryClient: QueryClient = createTestQueryClient()) => {
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return Wrapper;
};
