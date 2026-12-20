'use client';

import { useQueryClient } from '@tanstack/react-query';
import { authMeQueryOptions, useAuthMeQuery } from '@/services/cache/auth';
import { MODAL_TYPES, useModalStore } from '@/stores';

export function useAuthMe() {
  const { data, isPending, isError } = useAuthMeQuery();

  if (isPending) return { userId: null, isAuthenticated: false, isLoading: true };
  if (isError || !data) return { userId: null, isAuthenticated: false, isLoading: false };
  return { userId: data.id, isAuthenticated: true, isLoading: false };
}

/**
 * 로그인했는지 정한다. 로그인한 사용자의 id, 아니면 null. 로그인 창은 열지 않는다.
 * 로그인 정보를 받는 중이면 받는 중인 요청을 기다렸다가 정한다. 그때 누른 순간의 userId는 아직 비어 있어서 id를 돌려준다.
 */
export function useWaitForLogin() {
  const { userId, isLoading } = useAuthMe();
  const queryClient = useQueryClient();

  return async (): Promise<string | null> => {
    if (userId) return userId;
    if (!isLoading) return null;
    const me = await queryClient.fetchQuery(authMeQueryOptions).catch(() => null);
    return me?.id ?? null;
  };
}

/**
 * 로그인해야 하는 동작(보관함, 글쓰기, 내 프로필) 앞에서 부른다. 로그인했으면 그 사용자의 id, 아니면 로그인 창을 열고 null.
 * 받기 전에 누른 로그인한 사람에게 로그인 창을 띄우지 않고, 누른 것을 버리지도 않는다(useWaitForLogin).
 */
export function useRequireLogin() {
  const waitForLogin = useWaitForLogin();
  const openModal = useModalStore((s) => s.openModal);

  return async (): Promise<string | null> => {
    const userId = await waitForLogin();
    if (!userId) openModal(MODAL_TYPES.LOGIN);
    return userId;
  };
}
