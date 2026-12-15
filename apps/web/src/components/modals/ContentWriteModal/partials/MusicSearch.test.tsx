import { render, screen, fireEvent, waitFor } from '@testing-library/react';

import { MusicSearch } from './MusicSearch';
import type { MusicResponseDto as Music } from '@repo/dto';

const mockMusic: Music = {
  id: 'm1',
  trackUri: 'uri-1',
  provider: 'ITUNES' as Music['provider'],
  albumCoverUrl: 'https://example.com/a.jpg',
  title: 'Song A',
  artistName: 'Artist A',
  durationMs: 200000,
};

const mockEnsureMusicInDb = jest.fn();

jest.mock('@/hooks', () => {
  const actual = jest.requireActual('@/hooks');
  return {
    ...actual,
    useMusicActions: () => ({ ensureMusicInDb: mockEnsureMusicInDb }),
    useItunesSearch: jest.fn(() => ({ status: 'success', results: [mockMusic], errorMessage: null, trimmedQuery: 'song' })),
    useYoutubeSearch: jest.fn(() => ({ status: 'idle', results: [], errorMessage: null, trimmedQuery: '' })),
    usePlaylistRecommendations: jest.fn(() => ({
      status: 'idle',
      briefs: [],
      errorMessage: null,
      isFetching: false,
      selectedPlaylistId: null,
      refetch: jest.fn(),
      selectPlaylist: jest.fn(),
    })),
  };
});

const renderSearch = () => {
  const onAddMusics = jest.fn();
  render(<MusicSearch onAddMusics={onAddMusics} />);
  fireEvent.change(screen.getByPlaceholderText('어떤 음악을 공유하고 싶나요?'), { target: { value: 'song' } });
  return { onAddMusics };
};

describe('MusicSearch — 특성화 테스트 (search-widget-duplication #111)', () => {
  it('결과를 고르면 원본 Music 객체를 변환 없이 등록에 넘기고, 등록된 곡을 추가한다', async () => {
    const savedMusic = { ...mockMusic, id: '00000000-0000-7000-8000-000000000001' };
    mockEnsureMusicInDb.mockResolvedValue(savedMusic);
    const { onAddMusics } = renderSearch();

    fireEvent.click(screen.getByText('Song A'));

    expect(mockEnsureMusicInDb).toHaveBeenCalledWith(mockMusic);
    await waitFor(() => expect(onAddMusics).toHaveBeenCalledWith([savedMusic]));
  });

  it("'사용자' 검색 탭은 렌더링하지 않는다", () => {
    renderSearch();

    expect(screen.queryByRole('button', { name: '사용자' })).not.toBeInTheDocument();
  });
});
