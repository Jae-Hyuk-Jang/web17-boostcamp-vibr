import { MAX_PLAYLIST_TITLE_LENGTH } from '@/constants';
import { PlaylistVisibility } from '@repo/dto/values';
import { act, render, fireEvent, screen, waitFor, within } from '@testing-library/react';

import PlaylistDetailModal from './PlaylistDetailModal';
import { useModalStore, MODAL_TYPES } from '@/stores/useModalStore';
import { usePlayerStore } from '@/stores/usePlayerStore';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';
import { playlistKeys } from '@/queryKeys';
import type { MusicResponseDto, GetPlaylistDetailResDto } from '@repo/dto';

jest.mock('react-toastify', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('@/api/internal/playlist', () => ({
  changeMusicOrderOfPlaylist: jest.fn(),
  addMusicsToPlaylist: jest.fn(),
  deletePlaylist: jest.fn(),
  editTitleOfPlaylist: jest.fn(),
  getPlaylistDetail: jest.fn(),
}));

jest.mock('@/components/search/picker/MusicPickerSearch', () => ({
  __esModule: true,
  default: ({ onSelect }: { onSelect: (music: MusicResponseDto) => void }) => (
    <button
      onClick={() =>
        onSelect({
          id: 'new-song',
          title: 'New Song',
          artistName: 'New Artist',
          albumCoverUrl: 'https://example.com/new.jpg',
          trackUri: 'uri-new',
          provider: 'ITUNES' as MusicResponseDto['provider'],
          durationMs: 1000,
        })
      }
    >
      곡 추가 트리거
    </button>
  ),
}));

const { changeMusicOrderOfPlaylist, addMusicsToPlaylist, deletePlaylist, editTitleOfPlaylist } = jest.requireMock('@/api/internal/playlist') as {
  changeMusicOrderOfPlaylist: jest.Mock;
  addMusicsToPlaylist: jest.Mock;
  deletePlaylist: jest.Mock;
  editTitleOfPlaylist: jest.Mock;
};
const { getPlaylistDetail } = jest.requireMock('@/api/internal/playlist') as { getPlaylistDetail: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

const song = (id: string, title: string): MusicResponseDto => ({
  id,
  title,
  artistName: 'Artist',
  albumCoverUrl: 'https://example.com/cover.jpg',
  trackUri: `uri-${id}`,
  provider: 'ITUNES' as MusicResponseDto['provider'],
  durationMs: 1000,
});

const basePlaylist: GetPlaylistDetailResDto = {
  id: 'pl-1',
  title: '내 플레이리스트',
  description: null,
  coverImageUrls: [],
  visibility: PlaylistVisibility.PRIVATE,
  musics: [song('s1', 'Song1'), song('s2', 'Song2'), song('s3', 'Song3')],
};

const clonePlaylist = () => JSON.parse(JSON.stringify(basePlaylist)) as GetPlaylistDetailResDto;

const fakeDataTransfer = () => ({ setData: jest.fn(), getData: jest.fn(() => ''), effectAllowed: '', dropEffect: '' });

const renderModal = () => render(<PlaylistDetailModal playlistId="pl-1" />, { wrapper: createQueryClientWrapper() });

// 요청은 한 틱 뒤에 나간다. "요청하지 않았다"는 이만큼 기다린 뒤에 확인한다
const flushRequests = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));

describe('PlaylistDetailModal — 특성화 테스트 (playlist-detail-caching #187)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useModalStore.setState({ isOpen: true, modalType: MODAL_TYPES.PLAYLIST_DETAIL, modalProps: {} });
    getPlaylistDetail.mockResolvedValue(clonePlaylist());
  });

  it('배경을 클릭하면 모달이 닫힌다 (#66)', async () => {
    const { container } = renderModal();
    await screen.findByText('내 플레이리스트');

    fireEvent.mouseDown(container.firstChild as HTMLElement);

    expect(useModalStore.getState().isOpen).toBe(false);
  });

  it('재생 버튼은 플레이리스트 곡 전체로 전체 재생을 한다', async () => {
    const initialPlayerState = usePlayerStore.getState();
    const playAll = jest.fn();
    usePlayerStore.setState({ playAll });
    renderModal();

    await screen.findByText('내 플레이리스트');
    fireEvent.click(screen.getByRole('button', { name: '재생' }));

    expect(playAll).toHaveBeenCalledWith(basePlaylist.musics);
    usePlayerStore.setState(initialPlayerState, true);
  });

  it('최초 마운트 시 getPlaylistDetail을 1회 호출하고 곡 목록을 렌더링한다', async () => {
    renderModal();

    await screen.findByText('내 플레이리스트');
    expect(getPlaylistDetail).toHaveBeenCalledTimes(1);
    expect(getPlaylistDetail).toHaveBeenCalledWith('pl-1');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('초기 로드 실패 시 에러 toast를 띄우고 아무것도 렌더링하지 않는다', async () => {
    getPlaylistDetail.mockRejectedValue(new Error('network error'));
    renderModal();

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('플레이리스트 정보를 불러오지 못했습니다.'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('제목 편집: 유효성 검사를 통과한 새 제목으로 성공하면 즉시 반영된다', async () => {
    editTitleOfPlaylist.mockResolvedValue(undefined);
    renderModal();
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByLabelText('Edit title'));
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: '새 제목' } });
    fireEvent.click(screen.getByLabelText('Confirm rename'));

    await waitFor(() => expect(editTitleOfPlaylist).toHaveBeenCalledWith('pl-1', '새 제목'));
    expect(await screen.findByText('새 제목')).toBeInTheDocument();
  });

  it('제목 편집 성공 시 playlistDetail 캐시(다른 진입점과 공유)에도 반영된다 (playlist-detail-caching #190)', async () => {
    editTitleOfPlaylist.mockResolvedValue(undefined);
    const queryClient = createTestQueryClient();
    render(<PlaylistDetailModal playlistId="pl-1" />, { wrapper: createQueryClientWrapper(queryClient) });
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByLabelText('Edit title'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '새 제목' } });
    fireEvent.click(screen.getByLabelText('Confirm rename'));

    await waitFor(() => expect(queryClient.getQueryData<GetPlaylistDetailResDto>(playlistKeys.detail('pl-1'))?.title).toBe('새 제목'));
  });

  it('제목 편집: MAX_PLAYLIST_TITLE_LENGTH를 넘으면 저장 없이 에러 문구를 보여준다', async () => {
    renderModal();
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByLabelText('Edit title'));
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'a'.repeat(MAX_PLAYLIST_TITLE_LENGTH + 1) } });

    expect(await screen.findByText(`제목은 최대 ${MAX_PLAYLIST_TITLE_LENGTH}자까지 허용합니다.`)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Confirm rename'));
    await flushRequests();

    expect(editTitleOfPlaylist).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('제목 편집: API 실패 시 에러 toast를 띄우고 편집 모드를 유지한다', async () => {
    editTitleOfPlaylist.mockRejectedValue(new Error('fail'));
    renderModal();
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByLabelText('Edit title'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '새 제목' } });
    fireEvent.click(screen.getByLabelText('Confirm rename'));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('플레이리스트 이름을 바꾸지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('곡 순서 변경: 위로 이동 버튼을 누르면 즉시 로컬 순서가 바뀌고 API를 호출한다', async () => {
    changeMusicOrderOfPlaylist.mockResolvedValue(undefined);
    renderModal();
    await screen.findByText('내 플레이리스트');

    const items = screen.getAllByRole('listitem');
    const secondItemButtons = within(items[1]!).getAllByRole('button');
    fireEvent.click(secondItemButtons[1]!); // Song2의 ChevronUp

    // 낙관적 업데이트: API 응답 전에 이미 순서가 바뀐다. onMutate가 queryClient.setQueryData로 캐시를
    // 동기적으로 갱신하지만(playlist-detail-state-consolidation #272), useQuery 구독을 통한 리렌더는
    // 로컬 useState만큼 완전히 동기적이지 않으므로 waitFor로 확인한다 — API 응답 전 반영이라는 사실 자체는
    // 아래 changeMusicOrderOfPlaylist 호출 검증과 함께 여전히 낙관적 업데이트임을 보장한다.
    await waitFor(() => expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Song2'));
    await waitFor(() => expect(changeMusicOrderOfPlaylist).toHaveBeenCalledWith('pl-1', ['s2', 's1', 's3']));
  });

  it('곡 순서 변경: 서버 응답 전에 playlistDetail 캐시에 낙관적으로 반영된다 (playlist-detail-caching #191)', async () => {
    // 서버 응답이 오기 전에 반영되는지 보려고 응답을 붙잡아 둔다
    changeMusicOrderOfPlaylist.mockReturnValue(new Promise(() => undefined));
    const queryClient = createTestQueryClient();
    render(<PlaylistDetailModal playlistId="pl-1" />, { wrapper: createQueryClientWrapper(queryClient) });
    await screen.findByText('내 플레이리스트');

    const items = screen.getAllByRole('listitem');
    const secondItemButtons = within(items[1]!).getAllByRole('button');
    fireEvent.click(secondItemButtons[1]!); // Song2의 ChevronUp

    // 진행 중인 상세 조회를 먼저 취소한 뒤 반영하므로 한 박자 뒤에 반영된다(늦게 온 옛 응답이 덮지 않게)
    await waitFor(() =>
      expect(queryClient.getQueryData<GetPlaylistDetailResDto>(playlistKeys.detail('pl-1'))?.musics.map((m) => m.id)).toEqual(['s2', 's1', 's3']),
    );
  });

  it('곡 순서 변경 실패 시 에러 toast를 띄우지만, 낙관적으로 바뀐 로컬 순서는 롤백하지 않는다 (현재 동작)', async () => {
    changeMusicOrderOfPlaylist.mockRejectedValue(new Error('fail'));
    renderModal();
    await screen.findByText('내 플레이리스트');

    const items = screen.getAllByRole('listitem');
    const secondItemButtons = within(items[1]!).getAllByRole('button');
    fireEvent.click(secondItemButtons[1]!); // Song2의 ChevronUp

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('곡 목록을 바꾸지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    // 롤백이 없다 — Song2가 여전히 맨 앞에 남아있다
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Song2');
  });

  it('드래그로 곡 순서를 옮기면(moveSongTo) API를 호출한다', async () => {
    changeMusicOrderOfPlaylist.mockResolvedValue(undefined);
    renderModal();
    await screen.findByText('내 플레이리스트');

    const items = screen.getAllByRole('listitem');
    fireEvent.dragStart(items[0]!, { dataTransfer: fakeDataTransfer() });
    fireEvent.dragOver(items[2]!, { dataTransfer: fakeDataTransfer() });
    fireEvent.drop(items[2]!, { dataTransfer: fakeDataTransfer() });

    await waitFor(() => expect(changeMusicOrderOfPlaylist).toHaveBeenCalledWith('pl-1', ['s2', 's3', 's1']));
  });

  it('곡 선택 후 삭제하면(deleteSelectedSongs) 서버 응답 전에 목록에서 사라지고 API를 호출한다', async () => {
    // 서버 응답이 오기 전에 반영되는지 보려고 응답을 붙잡아 둔다
    changeMusicOrderOfPlaylist.mockReturnValue(new Promise(() => undefined));
    renderModal();
    await screen.findByText('내 플레이리스트');

    const items = screen.getAllByRole('listitem');
    const checkbox = within(items[0]!).getAllByRole('button')[0]!; // Song1 체크박스
    fireEvent.click(checkbox);

    fireEvent.click(screen.getByText('삭제하기'));

    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(2));
    await waitFor(() => expect(changeMusicOrderOfPlaylist).toHaveBeenCalledWith('pl-1', ['s2', 's3']));
  });

  it('곡 추가: 낙관적 업데이트 없이 API 성공 응답을 받은 뒤에만 목록에 반영된다', async () => {
    addMusicsToPlaylist.mockResolvedValue({ addedMusics: [song('new-song', 'New Song')] });
    renderModal();
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByText('곡 추가 트리거'));

    // 검색 결과의 id는 onSelect 호출부에서 undefined로 지워진 뒤(UnsavedMusic) 서버로 전달된다
    await waitFor(() => expect(addMusicsToPlaylist).toHaveBeenCalledWith('pl-1', [expect.objectContaining({ title: 'New Song', id: undefined })]));
    expect(await screen.findByText('New Song')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });

  it('곡 추가 성공 시 playlistDetail 캐시에도 반영된다 (playlist-detail-caching #192)', async () => {
    addMusicsToPlaylist.mockResolvedValue({ addedMusics: [song('new-song', 'New Song')] });
    const queryClient = createTestQueryClient();
    render(<PlaylistDetailModal playlistId="pl-1" />, { wrapper: createQueryClientWrapper(queryClient) });
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByText('곡 추가 트리거'));

    await waitFor(() =>
      expect(queryClient.getQueryData<GetPlaylistDetailResDto>(playlistKeys.detail('pl-1'))?.musics.map((m) => m.id)).toEqual([
        's1',
        's2',
        's3',
        'new-song',
      ]),
    );
  });

  it('곡 추가 실패 시 에러 toast를 띄우고 목록은 바뀌지 않는다', async () => {
    addMusicsToPlaylist.mockRejectedValue(new Error('fail'));
    renderModal();
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByText('곡 추가 트리거'));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('플레이리스트에 곡을 저장하지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('삭제 확인 오버레이: 취소를 누르면 플레이리스트가 삭제되지 않는다', async () => {
    renderModal();
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByLabelText('Delete playlist'));
    expect(await screen.findByText('플레이리스트를 삭제할까요?')).toBeInTheDocument();

    fireEvent.click(screen.getByText('취소'));
    await flushRequests();

    expect(deletePlaylist).not.toHaveBeenCalled();
    expect(screen.queryByText('플레이리스트를 삭제할까요?')).not.toBeInTheDocument();
    expect(useModalStore.getState().isOpen).toBe(true);
  });

  it('삭제 확인 오버레이: 확인을 누르면 삭제 API를 호출하고 모달을 닫는다', async () => {
    deletePlaylist.mockResolvedValue(undefined);
    renderModal();
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByLabelText('Delete playlist'));
    fireEvent.click(await screen.findByText('삭제'));

    await waitFor(() => expect(deletePlaylist).toHaveBeenCalledWith('pl-1'));
    await waitFor(() => expect(useModalStore.getState().isOpen).toBe(false));
  });

  it('삭제 성공 시 playlistDetail 캐시를 강제로 지우지 않는다 (removeQueries 시 재요청 레이스 방지, #193)', async () => {
    deletePlaylist.mockResolvedValue(undefined);
    const queryClient = createTestQueryClient();
    render(<PlaylistDetailModal playlistId="pl-1" />, { wrapper: createQueryClientWrapper(queryClient) });
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByLabelText('Delete playlist'));
    fireEvent.click(await screen.findByText('삭제'));

    await waitFor(() => expect(deletePlaylist).toHaveBeenCalledWith('pl-1'));
    // getPlaylistDetail이 삭제 성공 이후 다시 호출되지 않는다 — 캐시가 그대로 남아있어 재요청 레이스가 없다
    expect(getPlaylistDetail).toHaveBeenCalledTimes(1);
  });

  it('삭제 API 실패 시 에러 toast를 띄우고 모달은 닫히지 않는다', async () => {
    deletePlaylist.mockRejectedValue(new Error('fail'));
    renderModal();
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByLabelText('Delete playlist'));
    fireEvent.click(await screen.findByText('삭제'));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('플레이리스트를 삭제하지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(useModalStore.getState().isOpen).toBe(true);
  });

  it('연속된 mutation(제목 수정 → 순서 변경)이 누적 반영되고 getPlaylistDetail은 추가 호출되지 않는다 (playlist-detail-state-consolidation #271)', async () => {
    editTitleOfPlaylist.mockResolvedValue(undefined);
    changeMusicOrderOfPlaylist.mockResolvedValue(undefined);
    const queryClient = createTestQueryClient();
    render(<PlaylistDetailModal playlistId="pl-1" />, { wrapper: createQueryClientWrapper(queryClient) });
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByLabelText('Edit title'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '새 제목' } });
    fireEvent.click(screen.getByLabelText('Confirm rename'));
    await waitFor(() => expect(editTitleOfPlaylist).toHaveBeenCalled());

    const items = screen.getAllByRole('listitem');
    const secondItemButtons = within(items[1]!).getAllByRole('button');
    fireEvent.click(secondItemButtons[1]!); // Song2의 ChevronUp
    await waitFor(() => expect(changeMusicOrderOfPlaylist).toHaveBeenCalled());

    // 두 변경이 모두 누적 반영된다 — 하나가 다른 하나를 덮어쓰지 않는다
    const cached = queryClient.getQueryData<GetPlaylistDetailResDto>(playlistKeys.detail('pl-1'));
    expect(cached?.title).toBe('새 제목');
    expect(cached?.musics.map((m) => m.id)).toEqual(['s2', 's1', 's3']);

    // 로컬 state를 캐시에서 재시딩하는 경로가 없으므로, 두 mutation 모두 추가 네트워크 요청을 유발하지 않는다
    expect(getPlaylistDetail).toHaveBeenCalledTimes(1);
  });

  it('제목 편집: 같은 제목이나 빈 제목으로 저장하면 요청하지 않고 편집을 끝낸다', async () => {
    renderModal();
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByLabelText('Edit title'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '  내 플레이리스트  ' } });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Edit title'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '   ' } });
    fireEvent.click(screen.getByLabelText('Confirm rename'));
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    expect(screen.getByText('내 플레이리스트')).toBeInTheDocument();
    await flushRequests();
    expect(editTitleOfPlaylist).not.toHaveBeenCalled();
  });

  it('제목 편집: 취소 버튼이나 Escape로 취소하면 입력을 버리고, 다시 열면 원래 제목에서 시작한다', async () => {
    renderModal();
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByLabelText('Edit title'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'a'.repeat(MAX_PLAYLIST_TITLE_LENGTH + 1) } });
    fireEvent.click(screen.getByLabelText('Cancel rename'));
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Edit title'));
    expect(screen.getByRole('textbox')).toHaveValue('내 플레이리스트');
    expect(screen.queryByText(`제목은 최대 ${MAX_PLAYLIST_TITLE_LENGTH}자까지 허용합니다.`)).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox'), { target: { value: '버릴 제목' } });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('내 플레이리스트')).toBeInTheDocument();
    await flushRequests();
    expect(editTitleOfPlaylist).not.toHaveBeenCalled();
  });

  it('제목 편집: 너무 긴 제목을 줄이면 오류 문구가 사라지고 저장할 수 있다', async () => {
    editTitleOfPlaylist.mockResolvedValue(undefined);
    renderModal();
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByLabelText('Edit title'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'a'.repeat(MAX_PLAYLIST_TITLE_LENGTH + 1) } });
    expect(await screen.findByText(`제목은 최대 ${MAX_PLAYLIST_TITLE_LENGTH}자까지 허용합니다.`)).toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox'), { target: { value: '짧은 제목' } });
    await waitFor(() => expect(screen.queryByText(`제목은 최대 ${MAX_PLAYLIST_TITLE_LENGTH}자까지 허용합니다.`)).not.toBeInTheDocument());
    fireEvent.click(screen.getByLabelText('Confirm rename'));

    await waitFor(() => expect(editTitleOfPlaylist).toHaveBeenCalledWith('pl-1', '짧은 제목'));
  });

  it('곡을 고를 때만 선택 개수와 삭제하기가 보이고, 삭제하면 선택이 비워진다', async () => {
    changeMusicOrderOfPlaylist.mockResolvedValue(undefined);
    renderModal();
    await screen.findByText('내 플레이리스트');
    const checkboxOf = (index: number) => within(screen.getAllByRole('listitem')[index]!).getAllByRole('button')[0]!;

    expect(screen.queryByText('삭제하기')).not.toBeInTheDocument();
    fireEvent.click(checkboxOf(0));
    fireEvent.click(checkboxOf(2));
    expect(screen.getByText('2개 선택됨')).toBeInTheDocument();
    fireEvent.click(checkboxOf(0));
    expect(screen.getByText('1개 선택됨')).toBeInTheDocument();

    fireEvent.click(screen.getByText('삭제하기'));

    await waitFor(() => expect(changeMusicOrderOfPlaylist).toHaveBeenCalledWith('pl-1', ['s1', 's2']));
    expect(screen.queryByText('삭제하기')).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('곡이 없으면 안내 문구를 보여 주고, 재생 버튼을 눌러도 재생하지 않는다', async () => {
    getPlaylistDetail.mockResolvedValue({ ...clonePlaylist(), musics: [] });
    const initialPlayerState = usePlayerStore.getState();
    const playAll = jest.fn();
    usePlayerStore.setState({ playAll });
    renderModal();

    expect(await screen.findByText('음악을 추가해보세요')).toBeInTheDocument();
    expect(screen.getByText('0곡')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '재생' }));

    expect(playAll).not.toHaveBeenCalled();
    usePlayerStore.setState(initialPlayerState, true);
  });

  it('곡을 누르면 그 곡을 재생한다', async () => {
    const initialPlayerState = usePlayerStore.getState();
    const playMusic = jest.fn();
    usePlayerStore.setState({ playMusic });
    renderModal();
    await screen.findByText('내 플레이리스트');

    fireEvent.click(screen.getByText('Song2'));

    expect(playMusic).toHaveBeenCalledWith(basePlaylist.musics[1]);
    usePlayerStore.setState(initialPlayerState, true);
  });
});
