import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { toast } from 'react-toastify';
import type { QueryKey } from '@tanstack/react-query';
import type { MusicResponseDto as Music } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';

import { createQueryClient, getQueryClient } from './queryClient';
import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { authKeys, postKeys } from '@/services/cache/queryKeys';
import { MODAL_TYPES, useModalStore, usePlayerStore } from '@/stores';

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const runFailingMutation = async (meta?: { silent?: boolean; errorMessage?: string }) => {
  const queryClient = createQueryClient({ retry: false });
  const mutation = queryClient.getMutationCache().build(queryClient, {
    mutationFn: () => Promise.reject(new Error('fail')),
    meta,
  });
  await mutation.execute(undefined).catch(() => undefined);
};

describe('createQueryClient — mutation 실패 알림', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('meta.errorMessage가 있으면 그 문구를 한 번 보여 준다', async () => {
    await runFailingMutation({ errorMessage: '저장에 실패했습니다.' });

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith('저장에 실패했습니다.');
  });

  it('문구가 없으면 기본 문구를 보여 준다', async () => {
    await runFailingMutation();

    expect(toast.error).toHaveBeenCalledWith('요청 처리에 실패했습니다.');
  });

  it('meta.silent면 알리지 않는다', async () => {
    await runFailingMutation({ silent: true });

    expect(toast.error).not.toHaveBeenCalled();
  });
});

const music: Music = { id: 'm1', provider: MusicProvider.ITUNES, trackUri: 'u', albumCoverUrl: '', title: 't', artistName: 'a', durationMs: 1 };

/** sentToken을 실어 보낸 요청이 status로 실패한 오류. sentToken이 null이면 토큰 없이 보낸 요청이다 */
const failedRequest = (status: number, sentToken: string | null) => {
  const headers = new AxiosHeaders(sentToken ? { Authorization: `Bearer ${sentToken}` } : {});
  const config = { headers } as InternalAxiosRequestConfig;
  return new AxiosError('fail', 'ERR_BAD_REQUEST', config, null, { status, statusText: '', data: {}, headers: {}, config });
};

const setToken = (token: string) => sessionStorage.setItem(APP_ACCESS_TOKEN_STORAGE_KEY, token);
const tokenNow = () => sessionStorage.getItem(APP_ACCESS_TOKEN_STORAGE_KEY);

const { openModal: originalOpenModal } = useModalStore.getState();

describe('createQueryClient — 세션 만료', () => {
  const queryClient = createQueryClient({ retry: false });
  /** queryKey의 조회를 error로 실패시킨다 */
  const failQuery = (queryKey: QueryKey, error: Error) =>
    queryClient.fetchQuery({ queryKey, queryFn: () => Promise.reject(error) }).catch(() => undefined);

  beforeEach(() => {
    queryClient.clear();
    sessionStorage.clear();
    useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
    usePlayerStore.setState({ queue: [music], currentMusic: music });
  });

  afterEach(() => {
    useModalStore.setState({ openModal: originalOpenModal });
  });

  it('로그인 사용자 조회가 401이면 토큰과 재생 큐를 비우고 세션 만료 안내와 함께 로그인 창을 연다', async () => {
    setToken('token-1');

    await failQuery(authKeys.me(), failedRequest(401, 'token-1'));

    expect(tokenNow()).toBeNull();
    expect(usePlayerStore.getState().queue).toEqual([]);
    expect(useModalStore.getState()).toMatchObject({ isOpen: true, modalType: MODAL_TYPES.LOGIN, modalProps: { authError: 'session_expired' } });
  });

  it('다른 모달이 열려 있어도 로그인 창으로 바꿔 연다', async () => {
    setToken('token-1');
    useModalStore.setState({ isOpen: true, modalType: MODAL_TYPES.WRITE, modalProps: {} });

    await failQuery(authKeys.me(), failedRequest(401, 'token-1'));

    expect(useModalStore.getState()).toMatchObject({ modalType: MODAL_TYPES.LOGIN, modalProps: { authError: 'session_expired' } });
  });

  it('로그인 창이 열려 있으면 세션 만료 안내를 달아 다시 연다', async () => {
    setToken('token-1');
    useModalStore.setState({ isOpen: true, modalType: MODAL_TYPES.LOGIN, modalProps: {} });

    await failQuery(authKeys.me(), failedRequest(401, 'token-1'));

    expect(useModalStore.getState()).toMatchObject({ modalType: MODAL_TYPES.LOGIN, modalProps: { authError: 'session_expired' } });
  });

  it('다른 조회의 401은 로그인을 건드리지 않는다', async () => {
    setToken('token-1');

    await failQuery(postKeys.detail('p1'), failedRequest(401, 'token-1'));

    expect(tokenNow()).toBe('token-1');
    expect(useModalStore.getState().isOpen).toBe(false);
    expect(usePlayerStore.getState().queue).toEqual([music]);
  });

  it('토큰 없이 보낸 조회의 401은 그 사이 한 로그인을 건드리지 않는다', async () => {
    setToken('token-2');

    await failQuery(authKeys.me(), failedRequest(401, null));

    expect(tokenNow()).toBe('token-2');
    expect(useModalStore.getState().isOpen).toBe(false);
  });

  it('보낸 뒤에 다른 토큰으로 로그인했으면, 옛 토큰의 401은 새 로그인을 지우지 않는다', async () => {
    setToken('token-2');

    await failQuery(authKeys.me(), failedRequest(401, 'token-1'));

    expect(tokenNow()).toBe('token-2');
    expect(useModalStore.getState().isOpen).toBe(false);
  });

  it('같은 조회가 동시에 실패해도 로그인 창은 한 번만 연다', async () => {
    setToken('token-1');
    const openModal = jest.fn(originalOpenModal);
    useModalStore.setState({ openModal });

    await Promise.all([failQuery(authKeys.me(), failedRequest(401, 'token-1')), failQuery(authKeys.me(), failedRequest(401, 'token-1'))]);

    expect(openModal).toHaveBeenCalledTimes(1);
  });

  it('401이 아닌 실패는 로그인을 건드리지 않는다', async () => {
    setToken('token-1');

    await failQuery(authKeys.me(), failedRequest(500, 'token-1'));

    expect(tokenNow()).toBe('token-1');
    expect(useModalStore.getState().isOpen).toBe(false);
  });
});

describe('getQueryClient', () => {
  it('브라우저에서는 같은 QueryClient를 계속 쓴다', () => {
    expect(getQueryClient()).toBe(getQueryClient());
  });
});
