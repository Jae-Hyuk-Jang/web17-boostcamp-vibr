import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { LogEventDto } from '@repo/dto';

import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';

type Sent = { url?: string; auth?: string; eventTypes: string[] };

const sent: Sent[] = [];
let status = 200;

/** 요청을 보내지 않고 status로 답한다 */
const adapter = async (config: InternalAxiosRequestConfig) => {
  const { events } = JSON.parse(config.data as string) as { events: LogEventDto[] };
  sent.push({ url: config.url, auth: config.headers.Authorization as string | undefined, eventTypes: events.map((e) => e.eventType) });
  const response = { status, statusText: '', data: {}, headers: {}, config };
  if (status < 400) return response;
  throw new AxiosError('fail', 'ERR_BAD_RESPONSE', config, null, response);
};

const event = (eventType: string): LogEventDto => ({ eventType, source: 'fe_ux', occurredAt: '2026-01-01T00:00:00.000Z' }) as LogEventDto;

/** 모아 둔 이벤트가 모듈에 남으므로 테스트마다 새로 불러온다 */
let enqueueLog: (event: LogEventDto) => void;

describe('enqueueLog', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    jest.resetModules();
    // 모듈이 만드는 axios 인스턴스는 만들 때의 기본값을 가져가므로, 새로 불러온 axios의 기본값을 먼저 바꾼다
    (await import('axios')).default.defaults.adapter = adapter;
    ({ enqueueLog } = await import('./log'));
    sent.length = 0;
    status = 200;
    sessionStorage.clear();
    sessionStorage.setItem(APP_ACCESS_TOKEN_STORAGE_KEY, 'token-1');
  });

  afterEach(() => jest.useRealTimers());

  it('모았다가 3초 뒤에 토큰을 붙여 한 번에 보낸다', async () => {
    enqueueLog(event('A'));
    enqueueLog(event('B'));
    await jest.advanceTimersByTimeAsync(2900);
    expect(sent).toEqual([]);

    await jest.advanceTimersByTimeAsync(100);
    expect(sent).toEqual([{ url: '/logs', auth: 'Bearer token-1', eventTypes: ['A', 'B'] }]);
  });

  it('20개가 모이면 기다리지 않고 보낸다', async () => {
    for (let i = 0; i < 20; i += 1) enqueueLog(event(`E${i}`));
    await jest.advanceTimersByTimeAsync(0);

    expect(sent).toHaveLength(1);
    expect(sent[0]?.eventTypes).toHaveLength(20);
  });

  it('토큰이 없으면 보내지 않고 버린다', async () => {
    sessionStorage.clear();
    enqueueLog(event('A'));
    await jest.advanceTimersByTimeAsync(3000);

    sessionStorage.setItem(APP_ACCESS_TOKEN_STORAGE_KEY, 'token-1');
    enqueueLog(event('B'));
    await jest.advanceTimersByTimeAsync(3000);

    expect(sent.map((s) => s.eventTypes)).toEqual([['B']]);
  });

  it('401이면 다시 보내도 받지 않으므로 버린다', async () => {
    status = 401;
    enqueueLog(event('A'));
    await jest.advanceTimersByTimeAsync(3000);

    status = 200;
    await jest.advanceTimersByTimeAsync(30_000);

    expect(sent.map((s) => s.eventTypes)).toEqual([['A']]);
  });

  it('서버 오류면 되돌려 놓고 기다렸다가 다시 보낸다', async () => {
    status = 500;
    enqueueLog(event('A'));
    await jest.advanceTimersByTimeAsync(3000);
    expect(sent).toHaveLength(1);

    status = 200;
    await jest.advanceTimersByTimeAsync(30_000);

    expect(sent.map((s) => s.eventTypes)).toEqual([['A'], ['A']]);
  });

  it('/user/me가 아니므로 401이어도 로그아웃하지 않는다', async () => {
    status = 401;
    enqueueLog(event('A'));
    await jest.advanceTimersByTimeAsync(3000);

    expect(sessionStorage.getItem(APP_ACCESS_TOKEN_STORAGE_KEY)).toBe('token-1');
  });
});
