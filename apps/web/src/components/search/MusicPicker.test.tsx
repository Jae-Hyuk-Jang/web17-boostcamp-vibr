import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { MusicResponseDto as Music } from '@repo/dto';

import { playlistKeys } from '@/services/cache/queryKeys';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';

import MusicPicker from './MusicPicker';

const searchResult: Music = {
  id: 'm1',
  trackUri: 'uri-1',
  provider: 'ITUNES' as Music['provider'],
  albumCoverUrl: 'https://example.com/a.jpg',
  title: 'Song A',
  artistName: 'Artist A',
  durationMs: 200000,
};

const mockEnsureMusicInDb = jest.fn();

jest.mock('@/hooks/useMusicActions', () => ({ __esModule: true, default: () => ({ ensureMusicInDb: mockEnsureMusicInDb }) }));
jest.mock('@/hooks/search/useItunesSearch', () => ({
  __esModule: true,
  default: () => ({ status: 'success', results: [searchResult], errorMessage: null, trimmedQuery: 'song' }),
}));
jest.mock('@/hooks/search/useYoutubeSearch', () => ({
  __esModule: true,
  default: () => ({ status: 'idle', results: [], errorMessage: null, trimmedQuery: '' }),
}));
jest.mock('@/services/api/internal/playlist', () => ({ getAllPlaylists: jest.fn(), getPlaylistDetail: jest.fn() }));

const { getAllPlaylists, getPlaylistDetail } = jest.requireMock('@/services/api/internal/playlist') as {
  getAllPlaylists: jest.Mock;
  getPlaylistDetail: jest.Mock;
};

const brief = (id: string) => ({ id, title: `플리 ${id}`, tracksCount: 1, coverImageUrls: [] });
const detail = (id: string) => ({ id, title: `플리 ${id}`, musics: [{ ...searchResult, id: `${id}-song` }] });
const DETAIL_ERROR = '플레이리스트 상세를 불러오지 못했습니다.';

const searchInput = () => screen.getByPlaceholderText('어떤 음악을 공유하고 싶나요?');
const playlistButton = (id: string) => screen.findByRole('button', { name: new RegExp(`플리 ${id}`) });

const openPicker = (queryClient = createTestQueryClient()) => {
  const onAddMusics = jest.fn();
  render(<MusicPicker onAddMusics={onAddMusics} />, { wrapper: createQueryClientWrapper(queryClient) });
  fireEvent.focus(searchInput());
  return { onAddMusics, queryClient };
};

beforeEach(() => {
  jest.clearAllMocks();
  getAllPlaylists.mockResolvedValue([brief('p1'), brief('p2')]);
  getPlaylistDetail.mockImplementation(async (id: string) => detail(id));
});

describe('MusicPicker — 검색 결과', () => {
  it('고르면 원본 곡을 그대로 등록에 넘기고, 등록된 곡을 추가한 뒤 닫는다', async () => {
    const savedMusic = { ...searchResult, id: '00000000-0000-7000-8000-000000000001' };
    mockEnsureMusicInDb.mockResolvedValue(savedMusic);
    const { onAddMusics } = openPicker();

    fireEvent.change(searchInput(), { target: { value: 'song' } });
    fireEvent.click(screen.getByText('Song A'));

    await waitFor(() => expect(onAddMusics).toHaveBeenCalledWith([savedMusic]));
    expect(mockEnsureMusicInDb).toHaveBeenCalledWith(searchResult);
    expect(searchInput()).toHaveValue('');
    expect(screen.queryByText('Song A')).not.toBeInTheDocument();
  });
});

describe('MusicPicker — 내 플레이리스트', () => {
  it('고르면 그 안의 곡을 모두 추가하고 닫는다', async () => {
    const { onAddMusics } = openPicker();

    fireEvent.click(await playlistButton('p1'));

    await waitFor(() => expect(onAddMusics).toHaveBeenCalledWith(detail('p1').musics));
    expect(screen.queryByText(/추천/)).not.toBeInTheDocument();
  });

  it('받는 동안 고른 플레이리스트만 불러오는 중이라고 알린다', async () => {
    getPlaylistDetail.mockReturnValue(new Promise(() => undefined));
    openPicker();

    fireEvent.click(await playlistButton('p1'));

    await waitFor(async () => expect(await playlistButton('p1')).toHaveTextContent('불러오는 중'));
    expect(await playlistButton('p2')).toHaveTextContent('선택');
  });

  it('상세를 받지 못하면 목록을 그대로 두고 알리고, 다른 것을 고르면 알림을 지운다', async () => {
    getPlaylistDetail.mockRejectedValueOnce(new Error('network error'));
    const { onAddMusics } = openPicker();

    fireEvent.click(await playlistButton('p1'));
    expect(await screen.findByText(DETAIL_ERROR)).toBeInTheDocument();
    expect(onAddMusics).not.toHaveBeenCalled();
    // 불러오는 중 표시가 풀려 같은 플레이리스트를 다시 고를 수 있다
    expect(await playlistButton('p1')).toHaveTextContent('선택');
    expect(await playlistButton('p1')).toBeEnabled();

    getPlaylistDetail.mockReturnValue(new Promise(() => undefined));
    fireEvent.click(await playlistButton('p2'));
    await waitFor(() => expect(screen.queryByText(DETAIL_ERROR)).not.toBeInTheDocument());
  });

  it('플레이리스트 상세 모달과 같은 캐시를 쓴다. 이미 받은 상세는 다시 받지 않고, 새로 받은 것은 채워 둔다', async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(playlistKeys.detail('p1'), detail('p1'));
    const { onAddMusics } = openPicker(queryClient);

    fireEvent.click(await playlistButton('p1'));
    await waitFor(() => expect(onAddMusics).toHaveBeenCalledWith(detail('p1').musics));
    expect(getPlaylistDetail).not.toHaveBeenCalled();

    fireEvent.focus(searchInput());
    fireEvent.click(await playlistButton('p2'));
    await waitFor(() => expect(queryClient.getQueryData(playlistKeys.detail('p2'))).toEqual(detail('p2')));
  });

  it('[#224] 목록을 받지 못하면 "보관함이 비어있습니다" 대신 오류를 알리고, 다시 시도하면 목록을 보여 준다', async () => {
    getAllPlaylists.mockRejectedValueOnce(new Error('network error'));
    openPicker();

    expect(await screen.findByText('플레이리스트를 불러오지 못했습니다.')).toBeInTheDocument();
    expect(screen.queryByText('보관함이 비어있습니다.')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(await playlistButton('p1')).toBeInTheDocument();
  });

  it('받은 목록이 있으면 다시 받기가 실패해도 그 목록을 보여 준다', async () => {
    const { queryClient } = openPicker();
    await playlistButton('p1');

    getAllPlaylists.mockRejectedValue(new Error('network error'));
    await act(async () => queryClient.invalidateQueries({ queryKey: playlistKeys.mine() }));

    expect(getAllPlaylists).toHaveBeenCalledTimes(2);
    expect(queryClient.getQueryState(playlistKeys.mine())?.status).toBe('error');
    expect(await playlistButton('p1')).toBeInTheDocument();
    expect(screen.queryByText('플레이리스트를 불러오지 못했습니다.')).not.toBeInTheDocument();
  });

  it('받는 중과 비어 있을 때를 구분해 알린다', async () => {
    getAllPlaylists.mockResolvedValue([]);
    openPicker();

    expect(screen.getByText('불러오는 중...')).toBeInTheDocument();
    expect(await screen.findByText('보관함이 비어있습니다.')).toBeInTheDocument();
  });
});
