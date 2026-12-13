import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { PostResponseDto as Post } from '@repo/dto';

import PostHeader from './PostHeader';
import { feedKeys, playlistKeys, postKeys, profileKeys } from '@/queryKeys';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

jest.mock('react-toastify', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('@/components/ui/ConfirmToast', () => ({
  showConfirmToast: (_message: string, onConfirm: () => void) => onConfirm(),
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

describe('PostHeader — 삭제 동기화', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('삭제 성공 시 피드·프로필·보관함과 연결된 플레이리스트 상세를 갱신하고, 알린 뒤 onDeletePost를 부른다', async () => {
    deletePost.mockResolvedValue(undefined);
    const post = mockPost();
    const onDeletePost = jest.fn();
    const queryClient = createTestQueryClient();
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');

    render(<PostHeader post={post} isOwner onUserClick={jest.fn()} onDeletePost={onDeletePost} />, {
      wrapper: createQueryClientWrapper(queryClient),
    });

    fireEvent.click(screen.getByTitle('더보기'));
    fireEvent.click(screen.getByText('삭제하기'));

    await waitFor(() => expect(onDeletePost).toHaveBeenCalled());
    expect(deletePost).toHaveBeenCalledWith('post-1');
    expect(toast.success).toHaveBeenCalledWith('삭제했습니다.');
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

    fireEvent.click(screen.getByTitle('더보기'));
    fireEvent.click(screen.getByText('삭제하기'));
    await waitFor(() => expect(deletePost).toHaveBeenCalled());

    unmount();
    resolveDelete();

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('삭제했습니다.'));
  });

  it('삭제 실패 시 한 번만 알리고, 캐시를 갱신하지 않으며 onDeletePost를 부르지 않는다', async () => {
    deletePost.mockRejectedValue(new Error('fail'));
    const post = mockPost();
    const onDeletePost = jest.fn();
    const queryClient = createTestQueryClient();
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');

    render(<PostHeader post={post} isOwner onUserClick={jest.fn()} onDeletePost={onDeletePost} />, {
      wrapper: createQueryClientWrapper(queryClient),
    });

    fireEvent.click(screen.getByTitle('더보기'));
    fireEvent.click(screen.getByText('삭제하기'));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('게시글을 삭제하지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidateSpy).not.toHaveBeenCalled();
    expect(onDeletePost).not.toHaveBeenCalled();
  });

  it('isOwner가 false면 더보기 메뉴 버튼이 렌더링되지 않는다', () => {
    const post = mockPost();
    render(<PostHeader post={post} isOwner={false} onUserClick={jest.fn()} />, { wrapper: createQueryClientWrapper() });

    expect(screen.queryByTitle('더보기')).not.toBeInTheDocument();
  });
});
