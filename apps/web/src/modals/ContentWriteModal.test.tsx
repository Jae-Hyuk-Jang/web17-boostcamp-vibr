import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { MusicResponseDto as Music } from '@repo/dto';
import { PlaylistVisibility } from '@repo/dto/values';

import ContentWriteModal from './ContentWriteModal';
import { DEFAULT_IMAGES } from '@/constants';
import { MODAL_TYPES, useModalStore } from '@/stores/useModalStore';
import { createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';
import { clickBackdrop } from '@/test-utils/layerTestUtils';

// 글쓰기 모달을 진입점부터 실제 하위 컴포넌트와 훅으로 그리고, 서버 요청과 외부 검색만 바꿔 끼운다

jest.mock('react-toastify', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('@/services/api/internal/music', () => ({ createMusics: jest.fn() }));
jest.mock('@/services/api/internal/post', () => ({ createPost: jest.fn() }));
jest.mock('@/services/api/internal/playlist', () => ({ getAllPlaylists: jest.fn(), getPlaylistDetail: jest.fn() }));

// 외부 검색 결과(iTunes) 대신, 검색어가 있으면 결과 하나를 보여 주는 버튼으로 바꾼다
const SEARCH_RESULT_TITLE = '검색 결과 곡';
jest.mock('@/components/search/MusicPickerResults', () => ({
  __esModule: true,
  default: ({ query, onSelect }: { query: string; onSelect: (music: Music) => void }) =>
    query ? (
      <button
        type="button"
        onClick={() =>
          onSelect({
            id: 'itunes-123',
            title: '검색 결과 곡',
            artistName: '검색 가수',
            albumCoverUrl: 'https://example.com/search.jpg',
            trackUri: 'https://example.com/search.m4a',
            provider: 'itunes' as Music['provider'],
            durationMs: 1000,
          })
        }
      >
        검색 결과 곡
      </button>
    ) : null,
}));

const { createMusics } = jest.requireMock('@/services/api/internal/music') as { createMusics: jest.Mock };
const { createPost } = jest.requireMock('@/services/api/internal/post') as { createPost: jest.Mock };
const { getAllPlaylists, getPlaylistDetail } = jest.requireMock('@/services/api/internal/playlist') as {
  getAllPlaylists: jest.Mock;
  getPlaylistDetail: jest.Mock;
};
const { toast } = jest.requireMock('react-toastify') as { toast: { success: jest.Mock } };

const uuid = (n: number) => `00000000-0000-7000-8000-${String(n).padStart(12, '0')}`;
const song = (n: number, overrides: Partial<Music> = {}): Music => ({
  id: uuid(n),
  title: `곡${n}`,
  artistName: `가수${n}`,
  albumCoverUrl: `https://example.com/cover-${n}.jpg`,
  trackUri: `https://example.com/${n}.m4a`,
  provider: 'itunes' as Music['provider'],
  durationMs: 1000,
  ...overrides,
});

const openWrite = (initialMusics?: Music[]) =>
  useModalStore.setState({ isOpen: true, modalType: MODAL_TYPES.WRITE, modalProps: initialMusics ? { initialMusics } : {} });

const renderModal = (initialMusics?: Music[]) => {
  openWrite(initialMusics);
  return render(<ContentWriteModal />, { wrapper: createQueryClientWrapper() });
};

const selectedRows = () => screen.queryAllByRole('listitem');
const selectedTitles = () => selectedRows().map((row) => row.querySelector('[title]')!.getAttribute('title'));
const rowOf = (title: string) => selectedRows().find((row) => within(row).queryByText(title))!;
const rowButtons = (title: string) => within(rowOf(title)).getAllByRole('button'); // [위로, 아래로, 빼기]
const searchInput = () => screen.getByPlaceholderText('어떤 음악을 공유하고 싶나요?');
const submitButton = () => screen.getByRole('button', { name: '등록' });
// 표지는 '표지 이미지 변경' 버튼 안의 그림이다(그림 자체는 꾸밈이라 alt가 비어 있다)
const coverImg = () => screen.getByRole('button', { name: '표지 이미지 변경' }).querySelector('img') as HTMLImageElement;

// 요청은 한 틱 뒤에 나간다. "요청하지 않았다"는 이만큼 기다린 뒤에 확인한다
const flushRequests = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));

/** 글쓰기 요청에 넘긴 값(본문, 곡, 표지 파일) */
const sentPost = () => createPost.mock.calls[0]![0] as { content: string; musics: unknown[]; cover: File | null };

describe('ContentWriteModal', () => {
  const createObjectURL = jest.fn();
  const revokeObjectURL = jest.fn();

  beforeAll(() => {
    Object.assign(URL, { createObjectURL, revokeObjectURL });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    let blobCount = 0;
    createObjectURL.mockImplementation(() => `blob:cover-${++blobCount}`);
    createMusics.mockImplementation(async ({ musics }: { musics: Omit<Music, 'id'>[] }) => musics.map((dto) => ({ ...dto, id: uuid(900) })));
    createPost.mockResolvedValue(undefined);
    getAllPlaylists.mockResolvedValue([]);
  });

  describe('여닫기', () => {
    it('배경을 눌러도 닫히지 않는다', () => {
      renderModal();

      clickBackdrop();

      expect(useModalStore.getState().isOpen).toBe(true);
    });

    it('닫기 버튼을 누르면 닫힌다', () => {
      renderModal();

      fireEvent.click(screen.getByRole('button', { name: '닫기' }));

      expect(useModalStore.getState().isOpen).toBe(false);
    });
  });

  describe('고른 곡', () => {
    it('넘겨받은 곡을 같은 곡은 한 번만 넣어 보여 주고, 첫 곡 표지를 쓴다', () => {
      renderModal([song(1), song(2), song(1)]);

      expect(selectedTitles()).toEqual(['곡1', '곡2']);
      expect(screen.getByText('(2)', { exact: false })).toBeInTheDocument();
      expect(coverImg().src).toBe('https://example.com/cover-1.jpg');
    });

    it('곡이 없으면 안내 문구와 기본 표지를 보여 주고 등록할 수 없다', () => {
      renderModal();

      expect(screen.getByText('검색 또는 내 보관함에서 추가해주세요')).toBeInTheDocument();
      expect(coverImg().src).toBe(DEFAULT_IMAGES.ALBUM);
      expect(submitButton()).toBeDisabled();
    });

    it('순서를 바꾸고 뺄 수 있고, 표지는 그때의 첫 곡을 따른다', () => {
      renderModal([song(1), song(2), song(3)]);

      fireEvent.click(rowButtons('곡2')[0]!); // 곡2 위로
      expect(selectedTitles()).toEqual(['곡2', '곡1', '곡3']);
      expect(coverImg().src).toBe('https://example.com/cover-2.jpg');

      fireEvent.click(rowButtons('곡2')[1]!); // 곡2 아래로
      expect(selectedTitles()).toEqual(['곡1', '곡2', '곡3']);

      fireEvent.click(rowButtons('곡1')[2]!); // 곡1 빼기
      expect(selectedTitles()).toEqual(['곡2', '곡3']);
      expect(coverImg().src).toBe('https://example.com/cover-2.jpg');
    });
  });

  describe('음악 검색', () => {
    it('검색 결과를 고르면 곡을 등록한 뒤 목록 끝에 넣고, 검색을 닫는다', async () => {
      renderModal([song(1)]);

      fireEvent.change(searchInput(), { target: { value: '가수' } });
      fireEvent.click(screen.getByText(SEARCH_RESULT_TITLE));

      await waitFor(() => expect(selectedTitles()).toEqual(['곡1', SEARCH_RESULT_TITLE]));
      expect(createMusics).toHaveBeenCalledWith({
        musics: [expect.objectContaining({ title: SEARCH_RESULT_TITLE, trackUri: 'https://example.com/search.m4a' })],
      });
      expect(searchInput()).toHaveValue('');
      expect(screen.queryByText(SEARCH_RESULT_TITLE, { selector: 'button' })).not.toBeInTheDocument();
    });

    it('이미 고른 곡을 다시 고르면 한 번만 둔다', async () => {
      createMusics.mockImplementation(async ({ musics }: { musics: Omit<Music, 'id'>[] }) =>
        musics.map((dto) => ({ ...dto, id: uuid(1), title: '곡1' })),
      );
      renderModal([song(1)]);

      fireEvent.change(searchInput(), { target: { value: '가수' } });
      fireEvent.click(screen.getByText(SEARCH_RESULT_TITLE));

      await waitFor(() => expect(searchInput()).toHaveValue(''));
      expect(selectedTitles()).toEqual(['곡1']);
    });

    it('곡을 등록하지 못하면 넣지 않고, 검색어와 결과를 그대로 둬 다시 고를 수 있게 한다', async () => {
      createMusics.mockRejectedValue(new Error('fail'));
      renderModal([song(1)]);

      fireEvent.change(searchInput(), { target: { value: '가수' } });
      fireEvent.click(screen.getByText(SEARCH_RESULT_TITLE));
      await flushRequests();

      expect(selectedTitles()).toEqual(['곡1']);
      expect(searchInput()).toHaveValue('가수');
      expect(screen.getByText(SEARCH_RESULT_TITLE)).toBeInTheDocument();
    });

    it('검색어 없이 열면 내 플레이리스트를 보여 주고, 고르면 아직 없는 곡만 한 번씩 넣고 검색을 닫는다', async () => {
      getAllPlaylists.mockResolvedValue([
        { id: 'pl-1', title: '내 목록', coverImageUrls: [], tracksCount: 3, visibility: PlaylistVisibility.PRIVATE },
      ]);
      getPlaylistDetail.mockResolvedValue({
        id: 'pl-1',
        title: '내 목록',
        description: null,
        coverImageUrls: [],
        visibility: PlaylistVisibility.PRIVATE,
        musics: [song(2), song(1), song(3), song(2)],
      });
      renderModal([song(1)]);

      fireEvent.focus(searchInput());
      fireEvent.click(await screen.findByText('내 목록'));

      await waitFor(() => expect(selectedTitles()).toEqual(['곡1', '곡2', '곡3']));
      expect(screen.queryByText('추천 (내 플레이리스트)')).not.toBeInTheDocument();
    });

    it('검색창 바깥을 누르면 검색을 닫는다', async () => {
      renderModal();

      fireEvent.focus(searchInput());
      expect(await screen.findByText('추천 (내 플레이리스트)')).toBeInTheDocument();

      fireEvent.mouseDown(screen.getByText('내용'));

      expect(screen.queryByText('추천 (내 플레이리스트)')).not.toBeInTheDocument();
    });
  });

  describe('표지', () => {
    it('파일을 고르면 미리보기로 바꾸고, 바꾸거나 닫으면 앞의 미리보기를 해제한다', () => {
      const { container, unmount } = renderModal([song(1)]);
      const fileInput = container.ownerDocument.querySelector('input[type="file"]') as HTMLInputElement;

      fireEvent.change(fileInput, { target: { files: [new File(['a'], 'a.png', { type: 'image/png' })] } });
      expect(coverImg().src).toBe('blob:cover-1');

      fireEvent.change(fileInput, { target: { files: [new File(['b'], 'b.png', { type: 'image/png' })] } });
      expect(coverImg().src).toBe('blob:cover-2');
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:cover-1');

      unmount();
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:cover-2');
    });
  });

  describe('등록', () => {
    it('본문은 앞뒤 공백을 빼고, 곡은 순서대로, 표지 파일은 고른 것으로 보낸다. 서버 id가 아닌 곡 id는 보내지 않는다', async () => {
      const { container } = renderModal([song(1), song(2, { id: 'itunes-999' })]);
      const cover = new File(['a'], 'a.png', { type: 'image/png' });
      fireEvent.change(container.ownerDocument.querySelector('input[type="file"]') as HTMLInputElement, { target: { files: [cover] } });
      fireEvent.change(screen.getByPlaceholderText('이 음악에 대한 이야기를 들려주세요...'), { target: { value: '  좋은 노래  ' } });

      fireEvent.click(submitButton());

      await waitFor(() => expect(createPost).toHaveBeenCalledTimes(1));
      expect(sentPost().content).toBe('좋은 노래');
      expect(sentPost().musics).toEqual([
        {
          id: uuid(1),
          title: '곡1',
          artistName: '가수1',
          albumCoverUrl: 'https://example.com/cover-1.jpg',
          trackUri: 'https://example.com/1.m4a',
          provider: 'itunes',
          durationMs: 1000,
        },
        {
          title: '곡2',
          artistName: '가수2',
          albumCoverUrl: 'https://example.com/cover-2.jpg',
          trackUri: 'https://example.com/2.m4a',
          provider: 'itunes',
          durationMs: 1000,
        },
      ]);
      expect(sentPost().cover).toBe(cover);
    });

    it('표지를 고르지 않으면 표지 파일을 보내지 않는다', async () => {
      renderModal([song(1)]);

      fireEvent.click(submitButton());

      await waitFor(() => expect(createPost).toHaveBeenCalledTimes(1));
      expect(sentPost().cover).toBeNull();
    });

    it('등록하는 동안 버튼을 끄고, 성공하면 알리고 닫는다', async () => {
      let finish: () => void = () => undefined;
      createPost.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
      renderModal([song(1)]);

      fireEvent.click(submitButton());
      await waitFor(() => expect(submitButton()).toBeDisabled());

      await act(async () => finish());

      await waitFor(() => expect(useModalStore.getState().isOpen).toBe(false));
      expect(toast.success).toHaveBeenCalledWith('새 글이 등록되었습니다.');
    });

    it('등록에 실패하면 모달과 입력을 그대로 두고 다시 누를 수 있다', async () => {
      createPost.mockRejectedValue(new Error('fail'));
      renderModal([song(1)]);
      fireEvent.change(screen.getByPlaceholderText('이 음악에 대한 이야기를 들려주세요...'), { target: { value: '본문' } });

      fireEvent.click(submitButton());

      await waitFor(() => expect(submitButton()).toBeEnabled());
      expect(createPost).toHaveBeenCalledTimes(1);
      expect(useModalStore.getState().isOpen).toBe(true);
      expect(screen.getByPlaceholderText('이 음악에 대한 이야기를 들려주세요...')).toHaveValue('본문');
      expect(selectedTitles()).toEqual(['곡1']);
    });
  });

  it('열려 있는 동안 다른 곡으로 다시 열리면 처음부터 시작한다', async () => {
    const { container } = renderModal([song(1)]);
    fireEvent.change(container.ownerDocument.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [new File(['a'], 'a.png', { type: 'image/png' })] },
    });
    fireEvent.change(screen.getByPlaceholderText('이 음악에 대한 이야기를 들려주세요...'), { target: { value: '쓰던 글' } });
    fireEvent.change(searchInput(), { target: { value: '가수' } });

    act(() => useModalStore.getState().openModal(MODAL_TYPES.WRITE, { initialMusics: [song(5)] }));

    await waitFor(() => expect(selectedTitles()).toEqual(['곡5']));
    expect(screen.getByPlaceholderText('이 음악에 대한 이야기를 들려주세요...')).toHaveValue('');
    expect(searchInput()).toHaveValue('');
    expect(screen.queryByText(SEARCH_RESULT_TITLE)).not.toBeInTheDocument();
    expect(coverImg().src).toBe('https://example.com/cover-5.jpg');
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:cover-1');
  });
});
