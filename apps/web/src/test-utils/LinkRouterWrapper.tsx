import type { ReactNode } from 'react';
import type { NextRouter } from 'next/router';
import { RouterContext } from 'next/dist/shared/lib/router-context.shared-runtime';

/**
 * 테스트에서 next/link를 눌렀을 때 페이지를 옮기는 대신 push를 부르게 한다.
 * jest가 쓰는 next/link는 라우터가 없으면 누르기를 무시해서, onNavigate(모달 닫기 등)와 이동할 주소를 확인할 수 없다.
 */
export const createLinkRouterWrapper = (push: jest.Mock) => {
  const router = { push, prefetch: jest.fn().mockResolvedValue(undefined) } as unknown as NextRouter;
  return function LinkRouterWrapper({ children }: { children: ReactNode }) {
    return <RouterContext.Provider value={router}>{children}</RouterContext.Provider>;
  };
};
