import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { PlaylistBriefResDto } from '@repo/dto';
import { PlaylistVisibility } from '@repo/dto/values';

import Archive from './Archive';
import { MAX_PLAYLIST_TITLE_LENGTH } from '@/constants';
import { playlistKeys } from '@/services/cache/queryKeys';
import { MODAL_TYPES, useModalStore } from '@/stores/useModalStore';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';
import { clickBackdrop } from '@/test-utils/layerTestUtils';

// 보관함을 진입점부터 실제 항목·쿼리 훅으로 그리고, 서버 요청만 바꿔 끼운다

jest.mock('react-toastify', () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock('@/services/api/internal/playlist', () => ({
  deletePlaylist: jest.fn(),
  updatePlaylistTitle: jest.fn(),
  createPlaylist: jest.fn(),
  getAllPlaylists: jest.fn(),
}));
jest.mock('@/services/api/internal/auth', () => ({ authMe: jest.fn() }));

const { getAllPlaylists, updatePlaylistTitle, deletePlaylist } = jest.requireMock('@/services/api/internal/playlist') as {
  getAllPlaylists: jest.Mock;
  updatePlaylistTitle: jest.Mock;
  deletePlaylist: jest.Mock;
};

const { authMe } = jest.requireMock('@/services/api/internal/auth') as { authMe: jest.Mock };

const playlist = (n: number, overrides: Partial<PlaylistBriefResDto> = {}): PlaylistBriefResDto => ({
  id: `pl-${n}`,
  title: `플리${n}`,
  tracksCount: n,
  firstAlbumCoverUrl: '',
  coverImageUrls: [],
  visibility: PlaylistVisibility.PRIVATE,
  ...overrides,
});

const renderArchive = async (playlists: PlaylistBriefResDto[] = [playlist(1), playlist(2)]) => {
  getAllPlaylists.mockResolvedValue(playlists);
  const queryClient = createTestQueryClient();
  const utils = render(<Archive />, { wrapper: createQueryClientWrapper(queryClient) });
  if (playlists.length > 0) await screen.findByText(playlists[0]!.title);
  return { ...utils, queryClient };
};

// 요청은 한 틱 뒤에 나간다. "요청하지 않았다"는 이만큼 기다린 뒤에 확인한다
const flushRequests = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));

const itemOf = (title: string) => screen.getByText(title).closest('li') as HTMLElement;
const menuButtonOf = (title: string) => within(itemOf(title)).getByLabelText('더보기');
const openMenu = (title: string) => {
  fireEvent.mouseDown(menuButtonOf(title));
  fireEvent.click(menuButtonOf(title));
};
const startRename = (title: string) => {
  openMenu(title);
  fireEvent.click(screen.getByRole('button', { name: '이름 변경' }));
  return screen.getByDisplayValue(title) as HTMLInputElement;
};
const startDelete = (title: string) => {
  openMenu(title);
  fireEvent.click(screen.getByRole('button', { name: '삭제' }));
};
const confirmDialog = () => screen.getByRole('dialog', { name: '플레이리스트를 삭제할까요?' });
const openedModal = () => {
  const { isOpen, modalType, modalProps } = useModalStore.getState();
  return isOpen ? { modalType, modalProps } : null;
};

describe('Archive', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
    authMe.mockResolvedValue({ id: 'me' });
    updatePlaylistTitle.mockResolvedValue(undefined);
    deletePlaylist.mockResolvedValue(undefined);
  });

  describe('로그인', () => {
    beforeEach(() => {
      authMe.mockRejectedValue(new Error('401'));
    });

    it('로그인하지 않았으면 목록을 받지 않고, 로그인이 필요하다고 알리며 로그인 창을 띄운다', async () => {
      await renderArchive([]);

      expect(await screen.findByText('로그인이 필요합니다.')).toBeInTheDocument();
      expect(openedModal()?.modalType).toBe(MODAL_TYPES.LOGIN);
      await flushRequests();
      expect(getAllPlaylists).not.toHaveBeenCalled();
    });

    it('세션이 만료돼 로그인 창이 이미 떠 있으면 만료 안내를 덮지 않는다', async () => {
      useModalStore.setState({ isOpen: true, modalType: MODAL_TYPES.LOGIN, modalProps: { authError: 'session_expired' } });

      await renderArchive([]);
      await screen.findByText('로그인이 필요합니다.');

      expect(openedModal()).toEqual({ modalType: MODAL_TYPES.LOGIN, modalProps: { authError: 'session_expired' } });
    });

    it('로그인 창을 닫으면 다시 띄우지 않고, 안내 화면의 버튼으로 다시 열 수 있다', async () => {
      await renderArchive([]);
      await screen.findByText('로그인이 필요합니다.');

      act(() => useModalStore.getState().closeModal());
      await flushRequests();
      expect(openedModal()).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: '로그인하러 가기' }));
      expect(openedModal()?.modalType).toBe(MODAL_TYPES.LOGIN);
    });
  });

  describe('목록 조회', () => {
    it('마운트 시 getAllPlaylists를 1회 호출한다', async () => {
      await renderArchive();
      expect(getAllPlaylists).toHaveBeenCalledTimes(1);
    });

    it('다른 곳에서 플레이리스트 캐시가 무효화되면 목록을 다시 불러온다', async () => {
      const { queryClient } = await renderArchive();

      await queryClient.invalidateQueries({ queryKey: playlistKeys.mine() });

      await waitFor(() => expect(getAllPlaylists).toHaveBeenCalledTimes(2));
    });

    it('플레이리스트마다 제목과 곡 수를 보여 준다', async () => {
      await renderArchive([playlist(1), playlist(3)]);

      expect(screen.getByText('플리1')).toBeInTheDocument();
      expect(screen.getByText('1곡 저장됨')).toBeInTheDocument();
      expect(screen.getByText('플리3')).toBeInTheDocument();
      expect(screen.getByText('3곡 저장됨')).toBeInTheDocument();
    });

    it('받는 동안에는 불러오는 중으로 보여 준다', async () => {
      getAllPlaylists.mockReturnValue(new Promise(() => undefined));
      render(<Archive />, { wrapper: createQueryClientWrapper() });

      expect(await screen.findByRole('status')).toHaveTextContent('플레이리스트를 불러오는 중...');
      expect(screen.queryByText('아직 플레이리스트가 없어요.')).not.toBeInTheDocument();
    });

    it('플레이리스트가 없으면 안내 문구를 보여 준다', async () => {
      await renderArchive([]);

      expect(await screen.findByText('아직 플레이리스트가 없어요.')).toBeInTheDocument();
    });

    it('받지 못하면 오류 문구와 다시 시도를 보여 주고, 다시 시도하면 목록을 받는다', async () => {
      getAllPlaylists.mockRejectedValueOnce(new Error('fail')).mockResolvedValue([playlist(1)]);
      render(<Archive />, { wrapper: createQueryClientWrapper() });

      expect(await screen.findByText('플레이리스트를 불러오지 못했습니다.')).toBeInTheDocument();
      expect(screen.queryByText('아직 플레이리스트가 없어요.')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));

      expect(await screen.findByText('플리1')).toBeInTheDocument();
      expect(screen.queryByText('플레이리스트를 불러오지 못했습니다.')).not.toBeInTheDocument();
    });

    it('이미 받은 목록이 있으면 다시 받기에 실패해도 목록을 그대로 두고 다시 시도를 보여 준다', async () => {
      const { queryClient } = await renderArchive([playlist(1)]);
      getAllPlaylists.mockRejectedValueOnce(new Error('fail'));

      await act(() => queryClient.refetchQueries({ queryKey: playlistKeys.mine() }));

      expect(await screen.findByText('플레이리스트를 불러오지 못했습니다.')).toBeInTheDocument();
      expect(screen.getByText('플리1')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: '다시 시도' })).toBeInTheDocument();
    });
  });

  describe('열기', () => {
    it('항목을 누르면 그 플레이리스트의 상세 모달을 연다', async () => {
      await renderArchive();

      fireEvent.click(screen.getByText('플리2'));

      expect(openedModal()).toEqual({ modalType: MODAL_TYPES.PLAYLIST_DETAIL, modalProps: { playlistId: 'pl-2' } });
    });

    it('제목은 버튼이라 키보드로도 고를 수 있다', async () => {
      await renderArchive();

      const title = screen.getByRole('button', { name: '플리2' });
      title.focus();
      fireEvent.click(title);

      expect(title).toHaveFocus();
      expect(openedModal()).toEqual({ modalType: MODAL_TYPES.PLAYLIST_DETAIL, modalProps: { playlistId: 'pl-2' } });
    });
  });

  describe('메뉴', () => {
    it('더보기를 누르면 메뉴를 열고, 상세 모달은 열지 않는다', async () => {
      await renderArchive();

      openMenu('플리1');

      expect(screen.getByRole('button', { name: '이름 변경' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: '삭제' })).toBeInTheDocument();
      expect(menuButtonOf('플리1')).toHaveAttribute('aria-expanded', 'true');
      expect(openedModal()).toBeNull();
    });

    it('더보기를 다시 누르면 메뉴를 닫는다', async () => {
      await renderArchive();
      openMenu('플리1');

      openMenu('플리1');

      expect(screen.queryByRole('button', { name: '이름 변경' })).not.toBeInTheDocument();
    });

    it('메뉴 바깥을 누르면 닫는다', async () => {
      await renderArchive();
      openMenu('플리1');

      fireEvent.mouseDown(document.body);

      expect(screen.queryByRole('button', { name: '이름 변경' })).not.toBeInTheDocument();
    });

    it('Escape를 누르면 닫고, 포커스를 더보기 버튼으로 돌린다', async () => {
      await renderArchive();
      openMenu('플리1');
      screen.getByRole('button', { name: '이름 변경' }).focus();

      fireEvent.keyDown(document.activeElement!, { key: 'Escape' });

      expect(screen.queryByRole('button', { name: '이름 변경' })).not.toBeInTheDocument();
      expect(menuButtonOf('플리1')).toHaveFocus();
    });

    it('다른 항목의 메뉴를 열면 앞의 메뉴는 닫혀 하나만 남는다', async () => {
      await renderArchive();
      openMenu('플리1');

      openMenu('플리2');

      expect(screen.getAllByRole('button', { name: '이름 변경' })).toHaveLength(1);
    });
  });

  describe('메뉴 위치', () => {
    const placeMenuButton = (title: string, top: number) => {
      const rect = { top, bottom: top + 40, left: 300, right: 340, width: 40, height: 40, x: 300, y: top };
      jest.spyOn(menuButtonOf(title), 'getBoundingClientRect').mockReturnValue({ ...rect, toJSON: () => rect } as DOMRect);
    };
    const openedMenu = () => screen.getByRole('button', { name: '이름 변경' }).parentElement as HTMLElement;

    it('메뉴는 더보기 버튼 바로 옆에 그려, 스크롤하면 버튼과 함께 움직인다', async () => {
      await renderArchive();

      openMenu('플리1');

      expect(menuButtonOf('플리1').parentElement).toContainElement(openedMenu());
    });

    it('더보기 버튼이 화면 위쪽 절반에 있으면 아래로, 아래쪽 절반에 있으면 위로 연다', async () => {
      await renderArchive();

      placeMenuButton('플리1', 100);
      openMenu('플리1');
      expect(openedMenu()).toHaveAttribute('data-placement', 'below');
      openMenu('플리1');

      placeMenuButton('플리1', 700);
      openMenu('플리1');
      expect(openedMenu()).toHaveAttribute('data-placement', 'above');
    });
  });

  describe('이름 바꾸기', () => {
    it('Enter를 누르면 앞뒤 공백을 뺀 제목으로 저장하고 편집을 끝낸다', async () => {
      await renderArchive();
      const input = startRename('플리1');

      fireEvent.change(input, { target: { value: '  새 제목  ' } });
      fireEvent.keyDown(input, { key: 'Enter' });

      await waitFor(() => expect(updatePlaylistTitle).toHaveBeenCalledWith('pl-1', { title: '새 제목' }));
      await waitFor(() => expect(screen.queryByRole('textbox')).not.toBeInTheDocument());
      expect(updatePlaylistTitle).toHaveBeenCalledTimes(1);
      expect(openedModal()).toBeNull();
    });

    it('입력칸 바깥을 누르면(blur) 저장한다', async () => {
      await renderArchive();
      const input = startRename('플리1');

      fireEvent.change(input, { target: { value: '새 제목' } });
      fireEvent.blur(input);

      await waitFor(() => expect(updatePlaylistTitle).toHaveBeenCalledWith('pl-1', { title: '새 제목' }));
      await waitFor(() => expect(screen.queryByRole('textbox')).not.toBeInTheDocument());
    });

    it('Escape를 누르면 저장하지 않고 원래 제목으로 돌아간다', async () => {
      await renderArchive();
      const input = startRename('플리1');

      fireEvent.change(input, { target: { value: '버릴 제목' } });
      fireEvent.keyDown(input, { key: 'Escape' });
      await flushRequests();

      expect(updatePlaylistTitle).not.toHaveBeenCalled();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      expect(screen.getByText('플리1')).toBeInTheDocument();
    });

    it('비우거나 같은 제목이면 요청 없이 편집을 끝낸다', async () => {
      await renderArchive();

      fireEvent.keyDown(startRename('플리1'), { key: 'Enter' });
      await flushRequests();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

      const input = startRename('플리1');
      fireEvent.change(input, { target: { value: '   ' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      await flushRequests();

      expect(updatePlaylistTitle).not.toHaveBeenCalled();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      expect(screen.getByText('플리1')).toBeInTheDocument();
    });

    it('제목이 너무 길면 알리고 저장하지 않으며, 줄이면 저장할 수 있다', async () => {
      await renderArchive();
      const input = startRename('플리1');
      const tooLong = 'a'.repeat(MAX_PLAYLIST_TITLE_LENGTH + 1);

      fireEvent.change(input, { target: { value: tooLong } });
      expect(
        screen.getByText(`최대 ${MAX_PLAYLIST_TITLE_LENGTH}자까지 쓸 수 있습니다. 지금 ${MAX_PLAYLIST_TITLE_LENGTH + 1}자입니다.`),
      ).toBeInTheDocument();
      fireEvent.keyDown(input, { key: 'Enter' });
      await flushRequests();
      expect(updatePlaylistTitle).not.toHaveBeenCalled();
      expect(screen.getByRole('textbox')).toBeInTheDocument();

      fireEvent.change(input, { target: { value: '짧은 제목' } });
      expect(
        screen.queryByText(`최대 ${MAX_PLAYLIST_TITLE_LENGTH}자까지 쓸 수 있습니다. 지금 ${MAX_PLAYLIST_TITLE_LENGTH + 1}자입니다.`),
      ).not.toBeInTheDocument();
      fireEvent.keyDown(input, { key: 'Enter' });

      await waitFor(() => expect(updatePlaylistTitle).toHaveBeenCalledWith('pl-1', { title: '짧은 제목' }));
    });

    it('편집 중에는 항목이나 입력칸을 눌러도 상세 모달을 열지 않는다', async () => {
      await renderArchive();
      const input = startRename('플리1');

      fireEvent.click(input);
      fireEvent.click(input.closest('li') as HTMLElement);

      expect(openedModal()).toBeNull();
    });

    it('저장하지 못하면 편집을 그대로 두어 다시 저장할 수 있다', async () => {
      updatePlaylistTitle.mockRejectedValueOnce(new Error('fail'));
      await renderArchive();
      const input = startRename('플리1');

      fireEvent.change(input, { target: { value: '새 제목' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      await waitFor(() => expect(updatePlaylistTitle).toHaveBeenCalledTimes(1));
      await flushRequests();

      expect(screen.getByRole('textbox')).toHaveValue('새 제목');

      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
      await waitFor(() => expect(updatePlaylistTitle).toHaveBeenCalledTimes(2));
    });

    it('저장하는 동안 Enter를 다시 눌러도 요청은 한 번만 보낸다', async () => {
      let finish: () => void = () => undefined;
      updatePlaylistTitle.mockReturnValue(new Promise((resolve) => (finish = () => resolve(undefined))));
      await renderArchive();
      const input = startRename('플리1');

      fireEvent.change(input, { target: { value: '새 제목' } });
      // 같은 틱에 연달아 누른다(화면이 다시 그려지기 전)
      fireEvent.keyDown(input, { key: 'Enter' });
      fireEvent.keyDown(input, { key: 'Enter' });
      await waitFor(() => expect(updatePlaylistTitle).toHaveBeenCalledTimes(1));
      fireEvent.keyDown(input, { key: 'Enter' });
      fireEvent.blur(input);
      await flushRequests();

      expect(updatePlaylistTitle).toHaveBeenCalledTimes(1);
      await act(async () => finish());
    });
  });

  describe('삭제', () => {
    it('확인하면 삭제하고 목록을 다시 받는다', async () => {
      await renderArchive();
      startDelete('플리2');

      fireEvent.click(within(confirmDialog()).getByRole('button', { name: '삭제' }));

      await waitFor(() => expect(deletePlaylist).toHaveBeenCalledWith('pl-2'));
      await waitFor(() => expect(getAllPlaylists).toHaveBeenCalledTimes(2));
      expect(screen.queryByText('플레이리스트를 삭제할까요?')).not.toBeInTheDocument();
      expect(openedModal()).toBeNull();
    });

    it('취소하면 삭제하지 않고, 상세 모달도 열지 않는다', async () => {
      await renderArchive();
      startDelete('플리2');

      fireEvent.click(within(confirmDialog()).getByRole('button', { name: '취소' }));
      await flushRequests();

      expect(deletePlaylist).not.toHaveBeenCalled();
      expect(screen.queryByText('플레이리스트를 삭제할까요?')).not.toBeInTheDocument();
      expect(openedModal()).toBeNull();
    });

    it('확인창 바깥을 누르면 삭제하지 않고 닫는다', async () => {
      await renderArchive();
      startDelete('플리2');

      clickBackdrop();
      await flushRequests();

      expect(deletePlaylist).not.toHaveBeenCalled();
      expect(screen.queryByText('플레이리스트를 삭제할까요?')).not.toBeInTheDocument();
      expect(openedModal()).toBeNull();
    });
  });
});
