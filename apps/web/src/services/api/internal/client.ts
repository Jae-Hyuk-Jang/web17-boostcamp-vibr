import axios from 'axios';

import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { readStorage } from '@/utils/storage';

/** 서버에서 그릴 때는 저장소가 없어 null이다(그래서 헤더를 붙이지 않는다) */
const getSessionToken = (): string | null => readStorage('session', APP_ACCESS_TOKEN_STORAGE_KEY);

/**
 * apps/api를 부르는 axios 인스턴스. 저장된 토큰을 헤더로 보낸다.
 * 요청이 실패하면 그대로 넘긴다. 세션이 끝났을 때(/user/me의 401) 로그인 창을 여는 것은 쿼리 공용 정책(queryClient.ts)이 맡는다
 */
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
