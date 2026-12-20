import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { PostResponseDto as Post } from '@repo/dto';

import PostDetailActions from './PostDetailActions';
import { postKeys } from '@/services/cache/queryKeys';
import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';

jest.mock('react-toastify', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('@/services/api/internal/auth', () => ({ authMe: jest.fn() }));
jest.mock('@/services/api/internal/like', () => ({ addLike: jest.fn(), removeLike: jest.fn(), getLikedUsers: jest.fn() }));

const { authMe } = jest.requireMock('@/services/api/internal/auth') as { authMe: jest.Mock };
const { addLike } = jest.requireMock('@/services/api/internal/like') as { addLike: jest.Mock };

const post = { id: 'post-1', isLiked: false, likeCount: 7 } as Post;

const renderActions = ({ isLoggedIn = true } = {}) => {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(postKeys.detail('post-1'), post);
  if (isLoggedIn) seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true });
  else authMe.mockRejectedValue(new Error('401'));
  render(<PostDetailActions postId="post-1" />, { wrapper: createQueryClientWrapper(queryClient) });
};

describe('PostDetailActions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('좋아요 수는 게시글 상세 캐시의 값이다', () => {
    renderActions();

    expect(screen.getByText('좋아요 7개')).toBeInTheDocument();
  });

  it('좋아요를 누르면 요청하고, 요청이 끝날 때까지 버튼을 끈다', async () => {
    let finish: (value: unknown) => void = () => undefined;
    addLike.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    renderActions();

    fireEvent.click(screen.getByTitle('좋아요'));

    await waitFor(() => expect(screen.getByTitle('좋아요')).toBeDisabled());
    expect(addLike).toHaveBeenCalledWith({ postId: 'post-1' });
    finish({ postId: 'post-1', isLiked: true, likeCount: 8 });
    await waitFor(() => expect(screen.getByTitle('좋아요')).toBeEnabled());
  });

  it('로그인하지 않았으면 좋아요 버튼이 꺼져 있다', async () => {
    renderActions({ isLoggedIn: false });

    await waitFor(() => expect(authMe).toHaveBeenCalled());
    expect(screen.getByTitle('로그인 후 사용 가능')).toBeDisabled();
  });

  it('좋아요 수는 누를 수 없는 글자다(좋아요한 사람 목록은 게시글 카드에서 연다)', () => {
    renderActions();

    expect(screen.getByText('좋아요 7개').closest('button')).toBeNull();
  });
});
