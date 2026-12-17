import axios, { AxiosError } from 'axios';

import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { readStorage, removeStorage } from '@/utils/storage';
import { useModalStore, usePlayerStore, MODAL_TYPES } from '@/stores';

const AUTH_ME_PATH = '/user/me';
const SESSION_EXPIRED_CODE = 'session_expired';

/** 서버에서 그릴 때는 저장소가 없어 null이다(그래서 헤더를 붙이지 않고, 세션 만료 처리도 하지 않는다) */
const getSessionToken = (): string | null => readStorage('session', APP_ACCESS_TOKEN_STORAGE_KEY);

export const internalClient = axios.create({
  baseURL: '/api',
  timeout: 5000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

internalClient.interceptors.request.use((config) => {
  const token = getSessionToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/**
 * 세션 만료. /user/me가 401이면 토큰과 재생 큐를 비우고 로그인 창을 연다(열려 있던 모달은 로그인 창으로 바뀐다).
 * 다른 요청의 401은 부른 쪽이 다룬다. 요청 하나가 실패할 때마다 로그아웃되지 않게 하려는 것이다.
 * 보낸 토큰이 지금 토큰과 같을 때만 한다. 보낸 뒤에 다시 로그인했으면 새 로그인을 지우지 않고,
 * 동시에 온 401은 앞의 것이 토큰을 지운 뒤라 한 번만 처리된다.
 */
internalClient.interceptors.response.use(undefined, (error: AxiosError) => {
  const token = getSessionToken();
  const isAuthMe = error.config?.url?.endsWith(AUTH_ME_PATH) ?? false;
  const isSentWithCurrentToken = token !== null && error.config?.headers.Authorization === `Bearer ${token}`;

  if (error.response?.status === 401 && isAuthMe && isSentWithCurrentToken) {
    removeStorage('session', APP_ACCESS_TOKEN_STORAGE_KEY);
    usePlayerStore.getState().clearQueue();
    useModalStore.getState().openModal(MODAL_TYPES.LOGIN, { authError: SESSION_EXPIRED_CODE });
  }
  throw error;
});
