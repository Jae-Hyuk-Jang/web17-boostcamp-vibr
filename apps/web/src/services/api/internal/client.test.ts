import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';

import { internalClient } from './client';
import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';

const sentHeaders: Array<string | undefined> = [];

/** 요청을 보내지 않고 보낸 헤더만 기록한 뒤 성공으로 답한다 */
const answerOk: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
  sentHeaders.push(config.headers.Authorization as string | undefined);
  return { status: 200, statusText: '', data: {}, headers: {}, config };
};

const setToken = (token: string) => sessionStorage.setItem(APP_ACCESS_TOKEN_STORAGE_KEY, token);

describe('internalClient', () => {
  beforeEach(() => {
    sessionStorage.clear();
    sentHeaders.length = 0;
  });

  it('저장된 토큰을 Authorization 헤더로 보내고, 없으면 보내지 않는다', async () => {
    await internalClient.get('/post/1', { adapter: answerOk });
    setToken('token-1');
    await internalClient.get('/post/1', { adapter: answerOk });

    expect(sentHeaders).toEqual([undefined, 'Bearer token-1']);
  });
});
