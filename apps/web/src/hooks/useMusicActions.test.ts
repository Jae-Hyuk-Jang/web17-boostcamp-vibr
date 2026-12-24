import { act, renderHook, waitFor } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';
import type { MusicResponseDto as Music } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';
import useMusicActions from './useMusicActions';
import { MODAL_TYPES, useModalStore, usePlayerStore } from '@/stores';
import { authKeys } from '@/services/cache/queryKeys';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';

// 곡 등록 요청은 services/cache/music.ts의 useRegisterMusics가 보낸다
jest.mock('@/services/api/internal/music', () => ({
  createMusics: jest.fn(),
}));

jest.mock('@/services/api/internal/auth', () => ({ authMe: jest.fn(() => new Promise(() => {})) }));
jest.mock('@/services/api/internal/log', () => ({ ...jest.requireActual('@/services/api/internal/log'), enqueueLog: jest.fn() }));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const { createMusics } = jest.requireMock('@/services/api/internal/music') as { createMusics: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };
const { enqueueLog } = jest.requireMock('@/services/api/internal/log') as { enqueueLog: jest.Mock };
const { authMe } = jest.requireMock('@/services/api/internal/auth') as { authMe: jest.Mock };

const DB_ID = '019be163-4b37-76ad-aeb3-6986a3489de6';

const music = (id: string, title = id): Music => ({
  id,
  title,
  artistName: '가수',
  albumCoverUrl: 'cover',
  trackUri: `uri-${id}`,
  provider: MusicProvider.ITUNES,
  durationMs: 1000,
});

type AuthState = 'loggedIn' | 'guest' | 'loading';

/** 로그인 상태를 정하고 그린다. guest는 /user/me가 401로 끝난 상태, loading은 받는 중(끝나지 않는 요청)이다 */
const renderActions = async (auth: AuthState = 'loggedIn') => {
  const queryClient: QueryClient = createTestQueryClient();
  if (auth === 'loggedIn') queryClient.setQueryData(authKeys.me(), { id: 'me', nickname: '나', profileImgUrl: '' });
  if (auth === 'guest') authMe.mockRejectedValueOnce(new Error('401'));
  const rendered = renderHook(() => useMusicActions(), { wrapper: createQueryClientWrapper(queryClient) });
  if (auth === 'guest') await waitFor(() => expect(queryClient.getQueryState(authKeys.me())?.status).toBe('error'));
  return rendered;
};

describe('useMusicActions — 곡을 서버에 등록한 뒤 재생·글쓰기·보관함 저장으로 넘긴다(로그인하지 않은 재생은 등록하지 않는다)', () => {
  const initialPlayerState = usePlayerStore.getState();
  const playMusic = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    usePlayerStore.setState({ playMusic });
    useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
  });

  afterAll(() => {
    usePlayerStore.setState(initialPlayerState, true);
  });

  it('검색 결과의 곡을 재생하면 등록된 곡(DB id)으로 재생한다', async () => {
    createMusics.mockResolvedValue([music(DB_ID, '곡')]);
    const { result } = await renderActions();

    await act(() => result.current.addMusicToPlayer(music('external-1', '곡')));

    expect(playMusic).toHaveBeenCalledWith(music(DB_ID, '곡'));
  });

  it('등록에 실패하면 재생하지 않고 한 번 알린다(예외를 밖으로 던지지 않는다)', async () => {
    createMusics.mockRejectedValue(new Error('fail'));
    const { result } = await renderActions();

    await act(() => result.current.addMusicToPlayer(music('external-1')));

    expect(playMusic).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  it('글쓰기 모달을 등록된 곡으로 연다', async () => {
    createMusics.mockResolvedValue([music(DB_ID, '곡')]);
    const { result } = await renderActions();

    await act(() => result.current.openWriteModal([music('external-1', '곡')]));

    expect(useModalStore.getState().modalType).toBe(MODAL_TYPES.WRITE);
    expect(useModalStore.getState().modalProps).toEqual({ initialMusics: [music(DB_ID, '곡')] });
  });

  it('재생목록 전체를 보관함에 담을 때 같은 곡은 한 번만 등록해 넘긴다', async () => {
    createMusics.mockImplementation(async ({ musics }: { musics: { title: string }[] }) => musics.map((dto) => music(DB_ID, dto.title)));
    const { result } = await renderActions();

    await act(() => result.current.addToArchive([music('external-1', '곡'), music('external-1', '곡')]));

    expect(createMusics).toHaveBeenCalledTimes(1);
    expect(createMusics.mock.calls[0]?.[0].musics).toHaveLength(1);
    expect(useModalStore.getState().modalType).toBe(MODAL_TYPES.PLAYLIST_PICKER);
    expect(useModalStore.getState().modalProps).toEqual({ musics: [music(DB_ID, '곡')] });
  });

  it('등록에 실패하면 글쓰기·보관함 저장 모달을 열지 않는다', async () => {
    createMusics.mockRejectedValue(new Error('fail'));
    const { result } = await renderActions();

    await act(() => result.current.openWriteModal([music('external-1'), music('external-2')]));
    await act(() => result.current.addToArchive([music('external-3')]));

    expect(useModalStore.getState().isOpen).toBe(false);
    // 곡이 여럿이어도 동작 하나에 알림 하나
    expect(toast.error).toHaveBeenCalledTimes(2);
  });

  it('ensureMusicInDb는 등록에 실패하면 null을 준다(글쓰기 모달이 곡을 추가하지 않는다)', async () => {
    createMusics.mockRejectedValue(new Error('fail'));
    const { result } = await renderActions();

    let ensured: Music | null = music('placeholder');
    await act(async () => {
      ensured = await result.current.ensureMusicInDb(music('external-1'));
    });

    expect(ensured).toBeNull();
  });

  it('담기·글쓰기는 등록된 곡(DB id)으로 사용 기록을 남긴다', async () => {
    createMusics.mockResolvedValue([music(DB_ID, '곡')]);
    const { result } = await renderActions();

    await act(() => result.current.addToArchive([music('external-1', '곡')]));
    await act(() => result.current.openWriteModal([music('external-1', '곡')]));

    expect(enqueueLog.mock.calls.map(([event]) => [event.eventType, event.meta.musicIds])).toEqual([
      ['ARCHIVE_ADD_MUSICS', [DB_ID]],
      ['POST_ADD_MUSICS', [DB_ID]],
    ]);
  });

  it('로그인하지 않았으면 등록하지 않고 로그인 창을 연다', async () => {
    const { result } = await renderActions('guest');

    await act(() => result.current.addToArchive([music('external-1')]));

    expect(createMusics).not.toHaveBeenCalled();
    expect(useModalStore.getState().modalType).toBe(MODAL_TYPES.LOGIN);
  });

  it('로그인 정보를 받는 중에 누르면 받을 때까지 기다렸다가, 로그인했으면 그대로 글쓰기를 연다', async () => {
    let resolveMe: (me: unknown) => void = () => {};
    authMe.mockReturnValueOnce(new Promise((resolve) => (resolveMe = resolve)));
    createMusics.mockResolvedValue([music(DB_ID, '곡')]);
    const { result } = await renderActions('loading');

    let opening: Promise<void> = Promise.resolve();
    act(() => {
      opening = result.current.openWriteModal([music('external-1')]);
    });
    // 받기 전에는 로그인 창을 띄우지 않는다
    expect(useModalStore.getState().isOpen).toBe(false);

    await act(async () => {
      resolveMe({ id: 'me', nickname: '나', profileImgUrl: '' });
      await opening;
    });

    expect(useModalStore.getState().modalType).toBe(MODAL_TYPES.WRITE);
    expect(authMe).toHaveBeenCalledTimes(1); // 받는 중인 요청을 기다리고 새로 보내지 않는다
  });

  it('로그인 정보를 받는 중에 누르고 로그인하지 않은 것으로 끝나면 로그인 창을 연다', async () => {
    let rejectMe: (error: Error) => void = () => {};
    authMe.mockReturnValueOnce(new Promise((_, reject) => (rejectMe = reject)));
    const { result } = await renderActions('loading');

    let opening: Promise<void> = Promise.resolve();
    act(() => {
      opening = result.current.addToArchive([music('external-1')]);
    });
    await act(async () => {
      rejectMe(new Error('401'));
      await opening;
    });

    expect(createMusics).not.toHaveBeenCalled();
    expect(useModalStore.getState().modalType).toBe(MODAL_TYPES.LOGIN);
  });

  it('로그인하지 않았으면 곡을 등록하지 않고 받은 곡 그대로 재생한다(곡 등록은 로그인해야 한다)', async () => {
    const { result } = await renderActions('guest');

    await act(() => result.current.addMusicToPlayer(music('external-1', '곡')));

    expect(createMusics).not.toHaveBeenCalled();
    expect(playMusic).toHaveBeenCalledWith(music('external-1', '곡'));
    expect(useModalStore.getState().isOpen).toBe(false); // 재생에는 로그인 창을 띄우지 않는다
  });

  it('로그인 정보를 받는 중에 재생하면 기다렸다가, 로그인했으면 등록한 곡으로 재생한다', async () => {
    let resolveMe: (me: unknown) => void = () => {};
    authMe.mockReturnValueOnce(new Promise((resolve) => (resolveMe = resolve)));
    createMusics.mockResolvedValue([music(DB_ID, '곡')]);
    const { result } = await renderActions('loading');

    let playing: Promise<void> = Promise.resolve();
    act(() => {
      playing = result.current.addMusicToPlayer(music('external-1', '곡'));
    });
    expect(playMusic).not.toHaveBeenCalled();

    await act(async () => {
      resolveMe({ id: 'me', nickname: '나', profileImgUrl: '' });
      await playing;
    });

    expect(playMusic).toHaveBeenCalledWith(music(DB_ID, '곡'));
    expect(authMe).toHaveBeenCalledTimes(1);
  });

  it('로그인 정보를 받는 중에 재생하고 로그인하지 않은 것으로 끝나면 등록하지 않고 재생한다', async () => {
    let rejectMe: (error: Error) => void = () => {};
    authMe.mockReturnValueOnce(new Promise((_, reject) => (rejectMe = reject)));
    const { result } = await renderActions('loading');

    let playing: Promise<void> = Promise.resolve();
    act(() => {
      playing = result.current.addMusicToPlayer(music('external-1', '곡'));
    });
    await act(async () => {
      rejectMe(new Error('401'));
      await playing;
    });

    expect(createMusics).not.toHaveBeenCalled();
    expect(playMusic).toHaveBeenCalledWith(music('external-1', '곡'));
    expect(useModalStore.getState().isOpen).toBe(false);
  });

  it('곡이 없으면 로그인을 확인한 뒤 아무것도 열지 않는다', async () => {
    const { result } = await renderActions();

    await act(() => result.current.addToArchive([]));

    expect(createMusics).not.toHaveBeenCalled();
    expect(useModalStore.getState().isOpen).toBe(false);
  });
});
