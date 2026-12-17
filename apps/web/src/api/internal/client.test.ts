import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import type { MusicResponseDto as Music } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';

import { internalClient } from './client';
import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { MODAL_TYPES, useModalStore, usePlayerStore } from '@/stores';

const music: Music = { id: 'm1', provider: MusicProvider.ITUNES, trackUri: 'u', albumCoverUrl: '', title: 't', artistName: 'a', durationMs: 1 };

const sentHeaders: Array<string | undefined> = [];

/** 요청을 보내지 않고 status로 답한다. respond를 주면 답하기 직전에 부른다(그 사이 토큰이 바뀌는 경우) */
const answerWith =
  (status: number, respond?: () => void): AxiosAdapter =>
  async (config: InternalAxiosRequestConfig) => {
    sentHeaders.push(config.headers.Authorization as string | undefined);
    respond?.();
    const response = { status, statusText: '', data: {}, headers: {}, config };
    if (status < 400) return response;
    throw new AxiosError('fail', 'ERR_BAD_REQUEST', config, null, response);
  };

const setToken = (token: string) => sessionStorage.setItem(APP_ACCESS_TOKEN_STORAGE_KEY, token);
const tokenNow = () => sessionStorage.getItem(APP_ACCESS_TOKEN_STORAGE_KEY);
/** 실패하면 그 오류, 성공하면 null */
const get = (url: string, adapter: AxiosAdapter) =>
  internalClient.get(url, { adapter }).then(
    () => null,
    (e: AxiosError) => e,
  );

const { openModal: originalOpenModal } = useModalStore.getState();

describe('internalClient', () => {
  beforeEach(() => {
    sessionStorage.clear();
    sentHeaders.length = 0;
    useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
    usePlayerStore.setState({ queue: [music], currentMusic: music });
  });

  afterEach(() => {
    useModalStore.setState({ openModal: originalOpenModal });
  });

  it('저장된 토큰을 Authorization 헤더로 보내고, 없으면 보내지 않는다', async () => {
    await get('/post/1', answerWith(200));
    setToken('token-1');
    await get('/post/1', answerWith(200));

    expect(sentHeaders).toEqual([undefined, 'Bearer token-1']);
  });

  it('/user/me가 401이면 토큰과 재생 큐를 비우고 세션 만료 안내와 함께 로그인 창을 연다', async () => {
    setToken('token-1');

    const error = await get('/user/me', answerWith(401));

    expect(error).toBeInstanceOf(AxiosError);
    expect(tokenNow()).toBeNull();
    expect(usePlayerStore.getState().queue).toEqual([]);
    expect(useModalStore.getState()).toMatchObject({ isOpen: true, modalType: MODAL_TYPES.LOGIN, modalProps: { authError: 'session_expired' } });
  });

  it('다른 모달이 열려 있어도 로그인 창으로 바꿔 연다', async () => {
    setToken('token-1');
    useModalStore.setState({ isOpen: true, modalType: MODAL_TYPES.WRITE, modalProps: {} });

    await get('/user/me', answerWith(401));

    expect(useModalStore.getState()).toMatchObject({ modalType: MODAL_TYPES.LOGIN, modalProps: { authError: 'session_expired' } });
  });

  it('로그인 창이 열려 있으면 세션 만료 안내를 달아 다시 연다', async () => {
    setToken('token-1');
    useModalStore.setState({ isOpen: true, modalType: MODAL_TYPES.LOGIN, modalProps: {} });

    await get('/user/me', answerWith(401));

    expect(useModalStore.getState()).toMatchObject({ modalType: MODAL_TYPES.LOGIN, modalProps: { authError: 'session_expired' } });
  });

  it('다른 요청의 401은 로그인을 건드리지 않는다', async () => {
    setToken('token-1');

    await get('/post/1', answerWith(401));

    expect(tokenNow()).toBe('token-1');
    expect(useModalStore.getState().isOpen).toBe(false);
    expect(usePlayerStore.getState().queue).toEqual([music]);
  });

  it('토큰 없이 보낸 /user/me의 401은 로그인을 건드리지 않는다', async () => {
    await get(
      '/user/me',
      answerWith(401, () => setToken('token-2')),
    );

    expect(tokenNow()).toBe('token-2');
    expect(useModalStore.getState().isOpen).toBe(false);
  });

  it('보낸 뒤에 다른 토큰으로 로그인했으면, 옛 토큰의 401은 새 로그인을 지우지 않는다', async () => {
    setToken('token-1');

    await get(
      '/user/me',
      answerWith(401, () => setToken('token-2')),
    );

    expect(tokenNow()).toBe('token-2');
    expect(useModalStore.getState().isOpen).toBe(false);
  });

  it('/user/me 401이 동시에 여러 번 와도 로그인 창은 한 번만 연다', async () => {
    setToken('token-1');
    const openModal = jest.fn(originalOpenModal);
    useModalStore.setState({ openModal });

    await Promise.all([get('/user/me', answerWith(401)), get('/user/me', answerWith(401))]);

    expect(openModal).toHaveBeenCalledTimes(1);
  });

  it('401이 아닌 실패는 그대로 넘기고 로그인을 건드리지 않는다', async () => {
    setToken('token-1');

    const error = await get('/user/me', answerWith(500));

    expect(error?.response?.status).toBe(500);
    expect(tokenNow()).toBe('token-1');
    expect(useModalStore.getState().isOpen).toBe(false);
  });
});
