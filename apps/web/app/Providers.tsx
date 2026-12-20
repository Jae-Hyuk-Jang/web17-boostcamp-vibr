'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { getQueryClient } from '@/services/cache/queryClient';

interface ProvidersProps {
  children: React.ReactNode;
}

/**
 * 레이아웃(서버 컴포넌트)이 쓰는 클라이언트 Provider.
 * QueryClient는 서버에서 브라우저로 넘길 수 없는 값이라 여기서(브라우저 쪽에서) 만들어 넘긴다.
 */
export default function Providers({ children }: ProvidersProps) {
  const queryClient = getQueryClient();
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
