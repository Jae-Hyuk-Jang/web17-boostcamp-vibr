import { act, fireEvent, render, screen } from '@testing-library/react';
import type { PostResponseDto as Post } from '@repo/dto';

import ProfilePosts from './ProfilePosts';
import { postKeys } from '@/services/cache/queryKeys';
import { MODAL_TYPES, useModalStore } from '@/stores';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockPush }) }));
const mockUseIsMobile = jest.fn();
jest.mock('@/hooks/useIsMobile', () => ({ __esModule: true, default: () => mockUseIsMobile() }));

const post: Post = {
  id: 'post-1',
  author: { id: 'user-1', nickname: 'user', profileImgUrl: null },
  playlist: { id: 'playlist-1', title: '플레이리스트', coverImageUrls: [], tracksCount: 0 },
  coverImgUrl: 'https://example.com/cover.jpg',
  musics: [],
  content: '',
  likeCount: 3,
  commentCount: 1,
  createdAt: new Date().toISOString(),
  isEdited: false,
  isLiked: false,
};

const renderGrid = (queryClient = createTestQueryClient()) =>
  render(<ProfilePosts posts={[post]} isMyProfile={false} userId="user-1" />, { wrapper: createQueryClientWrapper(queryClient) });

describe('ProfilePosts — 프로필의 게시글 격자', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
  });

  it('게시글은 키보드로 갈 수 있는 버튼이고, 넓은 화면에서는 상세 모달을 연다', () => {
    mockUseIsMobile.mockReturnValue(false);
    renderGrid();

    fireEvent.click(screen.getByRole('button', { name: '게시글 보기, 좋아요 3개, 댓글 1개' }));

    expect(useModalStore.getState().modalType).toBe(MODAL_TYPES.POST_DETAIL);
    expect(useModalStore.getState().modalProps).toEqual({ postId: 'post-1' });
  });

  it('좁은 화면에서는 게시글 목록 화면으로 간다', () => {
    mockUseIsMobile.mockReturnValue(true);
    renderGrid();

    fireEvent.click(screen.getByRole('button', { name: /게시글 보기/ }));

    expect(mockPush).toHaveBeenCalledWith('/profile/user-1/posts?postId=post-1');
  });

  it('좋아요·댓글 수는 게시글 상세 캐시를 따른다(다른 화면에서 누른 좋아요가 목록을 다시 받지 않아도 보인다)', async () => {
    mockUseIsMobile.mockReturnValue(false);
    const queryClient = createTestQueryClient();
    renderGrid(queryClient);

    act(() => {
      queryClient.setQueryData<Post>(postKeys.detail('post-1'), { ...post, likeCount: 4, commentCount: 2 });
    });

    expect(await screen.findByRole('button', { name: '게시글 보기, 좋아요 4개, 댓글 2개' })).toBeInTheDocument();
  });
});
