import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import type { PostResponseDto as Post } from '@repo/dto';

import PostHeader from './PostHeader';
import { feedKeys, playlistKeys, postKeys, profileKeys } from '@/queryKeys';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

jest.mock('react-toastify', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('@/api/internal/post', () => ({
  deletePost: jest.fn(),
}));

const { deletePost } = jest.requireMock('@/api/internal/post') as { deletePost: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { success: jest.Mock; error: jest.Mock } };

const mockPost = (overrides: Partial<Post> = {}): Post => ({
  id: 'post-1',
  author: { id: 'author-1', nickname: 'author', profileImgUrl: null },
  playlist: { id: 'playlist-test', title: '테스트 플레이리스트', coverImageUrls: [], tracksCount: 0 },
  coverImgUrl: '',
  musics: [],
  content: 'content',
  likeCount: 0,
  commentCount: 0,
  createdAt: new Date().toISOString(),
  isEdited: false,
  isLiked: false,
  ...overrides,
});

// 메뉴에서 삭제를 고르고 확인창에서 한 번 더 누른다
const confirmDelete = () => {
  fireEvent.click(screen.getByTitle('더보기'));
  fireEvent.click(screen.getByText('삭제하기'));
  fireEvent.click(within(screen.getByRole('dialog', { name: '게시글을 삭제할까요?' })).getByRole('button', { name: '삭제' }));
};

describe('PostHeader — 삭제 동기화', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('삭제하기를 고르면 메뉴를 닫고 확인창을 띄우며, 취소하면 지우지 않는다', () => {
    render(<PostHeader post={mockPost()} isOwner onUserClick={jest.fn()} />, { wrapper: createQueryClientWrapper() });

    fireEvent.click(screen.getByTitle('더보기'));
    fireEvent.click(screen.getByText('삭제하기'));

    expect(screen.queryByText('수정하기')).not.toBeInTheDocument();
    const dialog = screen.getByRole('dialog', { name: '게시글을 삭제할까요?' });
    fireEvent.click(within(dialog).getByRole('button', { name: '취소' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(deletePost).not.toHaveBeenCalled();
  });

  it('isDeletable이 false면(게시글 상세 모달) 메뉴에 삭제하기가 없다', () => {
    render(<PostHeader post={mockPost()} isOwner isDeletable={false} onUserClick={jest.fn()} onEditPost={jest.fn()} />, {
      wrapper: createQueryClientWrapper(),
    });

    fireEvent.click(screen.getByTitle('더보기'));

    expect(screen.getByText('수정하기')).toBeInTheDocument();
    expect(screen.queryByText('삭제하기')).not.toBeInTheDocument();
  });

  it('삭제 성공 시 피드·프로필·보관함과 연결된 플레이리스트 상세를 갱신하고 알린다', async () => {
    deletePost.mockResolvedValue(undefined);
    const post = mockPost();
    const queryClient = createTestQueryClient();
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');

    render(<PostHeader post={post} isOwner onUserClick={jest.fn()} />, {
      wrapper: createQueryClientWrapper(queryClient),
    });

    confirmDelete();

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('삭제했습니다.'));
    expect(deletePost).toHaveBeenCalledWith('post-1');
    const invalidatedKeys = invalidateSpy.mock.calls.map(([filters]) => filters?.queryKey);
    expect(invalidatedKeys).toEqual(
      expect.arrayContaining([
        feedKeys.all,
        profileKeys.grids(),
        profileKeys.postsFeeds(),
        playlistKeys.mine(),
        postKeys.details(),
        playlistKeys.detail('playlist-test'),
      ]),
    );
  });

  it('목록이 갱신되며 이 카드가 먼저 사라져도 삭제 성공을 알린다', async () => {
    let resolveDelete: () => void = () => undefined;
    deletePost.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveDelete = resolve;
      }),
    );
    const { unmount } = render(<PostHeader post={mockPost()} isOwner onUserClick={jest.fn()} />, { wrapper: createQueryClientWrapper() });

    confirmDelete();
    await waitFor(() => expect(deletePost).toHaveBeenCalled());

    unmount();
    resolveDelete();

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('삭제했습니다.'));
  });

  it('삭제 실패 시 한 번만 알리고, 캐시를 갱신하지 않는다', async () => {
    deletePost.mockRejectedValue(new Error('fail'));
    const post = mockPost();
    const queryClient = createTestQueryClient();
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');

    render(<PostHeader post={post} isOwner onUserClick={jest.fn()} />, {
      wrapper: createQueryClientWrapper(queryClient),
    });

    confirmDelete();

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('게시글을 삭제하지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidateSpy).not.toHaveBeenCalled();
  });

  it('isOwner가 false면 더보기 메뉴 버튼이 렌더링되지 않는다', () => {
    const post = mockPost();
    render(<PostHeader post={post} isOwner={false} onUserClick={jest.fn()} />, { wrapper: createQueryClientWrapper() });

    expect(screen.queryByTitle('더보기')).not.toBeInTheDocument();
  });
});
