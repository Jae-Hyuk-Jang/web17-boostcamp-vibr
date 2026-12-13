import { act, renderHook } from '@testing-library/react';
import type { MusicResponseDto as Music } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';
import useMusicActions from './useMusicActions';
import { MODAL_TYPES, useModalStore, usePlayerStore } from '@/stores';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';

// 곡 등록 요청은 queries/music.ts의 useRegisterMusics가 보낸다
jest.mock('@/api/internal/music', () => ({
  createMusic: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const { createMusic } = jest.requireMock('@/api/internal/music') as { createMusic: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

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

const renderActions = () => renderHook(() => useMusicActions(), { wrapper: createQueryClientWrapper(createTestQueryClient()) });

describe('useMusicActions — 곡을 서버에 등록한 뒤 재생·글쓰기·보관함 저장으로 넘긴다', () => {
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
    createMusic.mockResolvedValue(music(DB_ID, '곡'));
    const { result } = renderActions();

    await act(() => result.current.addMusicToPlayer(music('external-1', '곡')));

    expect(playMusic).toHaveBeenCalledWith(music(DB_ID, '곡'));
  });

  it('등록에 실패하면 재생하지 않고 한 번 알린다(예외를 밖으로 던지지 않는다)', async () => {
    createMusic.mockRejectedValue(new Error('fail'));
    const { result } = renderActions();

    await act(() => result.current.addMusicToPlayer(music('external-1')));

    expect(playMusic).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  it('글쓰기 모달을 등록된 곡으로 연다', async () => {
    createMusic.mockResolvedValue(music(DB_ID, '곡'));
    const { result } = renderActions();

    await act(() => result.current.openWriteModalWithMusic(music('external-1', '곡')));

    expect(useModalStore.getState().modalType).toBe(MODAL_TYPES.WRITE);
    expect(useModalStore.getState().modalProps).toEqual({ initialMusics: [music(DB_ID, '곡')] });
  });

  it('재생목록 전체를 보관함에 담을 때 같은 곡은 한 번만 등록해 넘긴다', async () => {
    createMusic.mockImplementation(async (dto: { title: string }) => music(DB_ID, dto.title));
    const { result } = renderActions();

    await act(() => result.current.addQueueToArchive([music('external-1', '곡'), music('external-1', '곡')]));

    expect(createMusic).toHaveBeenCalledTimes(1);
    expect(useModalStore.getState().modalType).toBe(MODAL_TYPES.PLAYLIST_PICKER);
    expect(useModalStore.getState().modalProps).toEqual({ musics: [music(DB_ID, '곡')] });
  });

  it('등록에 실패하면 글쓰기·보관함 저장 모달을 열지 않는다', async () => {
    createMusic.mockRejectedValue(new Error('fail'));
    const { result } = renderActions();

    await act(() => result.current.openWriteModalWithQueue([music('external-1'), music('external-2')]));
    await act(() => result.current.addMusicToArchive(music('external-3')));

    expect(useModalStore.getState().isOpen).toBe(false);
    // 곡이 여럿이어도 동작 하나에 알림 하나
    expect(toast.error).toHaveBeenCalledTimes(2);
  });

  it('ensureMusicInDb는 등록에 실패하면 null을 준다(글쓰기 모달이 곡을 추가하지 않는다)', async () => {
    createMusic.mockRejectedValue(new Error('fail'));
    const { result } = renderActions();

    let ensured: Music | null = music('placeholder');
    await act(async () => {
      ensured = await result.current.ensureMusicInDb(music('external-1'));
    });

    expect(ensured).toBeNull();
  });
});
