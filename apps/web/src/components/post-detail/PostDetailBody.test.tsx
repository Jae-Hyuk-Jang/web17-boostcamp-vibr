import { render, screen } from '@testing-library/react';
import type { PostResponseDto as Post } from '@repo/dto';

import PostDetailBody from './PostDetailBody';
import type { usePostCommentThread } from '@/hooks/post-detail/usePostCommentThread';

type PostCommentThread = ReturnType<typeof usePostCommentThread>;
import type { CommentDto } from '@repo/dto';
import { postKeys } from '@/services/cache/queryKeys';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';

jest.mock('@/services/api/internal/post', () => ({ getPostDetail: jest.fn(() => new Promise(() => undefined)) }));

const post = {
  id: 'post-1',
  author: { id: 'author-1', nickname: '작성자', profileImgUrl: null },
  content: '게시글 본문',
} as Post;

const comment = (id: string, content: string): CommentDto => ({
  id,
  content,
  createdAt: new Date().toISOString(),
  author: { id: 'u', nickname: 'u', profileImgUrl: null },
});

const renderBody = (overrides: Partial<PostCommentThread> = {}) => {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(postKeys.detail('post-1'), post);
  const commentThread: PostCommentThread = {
    comments: [],
    isLoading: false,
    isAuthenticated: true,
    draft: '',
    setDraft: jest.fn(),
    submit: jest.fn(),
    isSubmitting: false,
    ...overrides,
  };
  render(<PostDetailBody postId="post-1" commentThread={commentThread} />, { wrapper: createQueryClientWrapper(queryClient) });
};

describe('PostDetailBody', () => {
  it('작성자와 본문은 게시글 상세 캐시의 값이다', () => {
    renderBody();

    expect(screen.getByText('작성자')).toBeInTheDocument();
    expect(screen.getByText('게시글 본문')).toBeInTheDocument();
  });

  it('댓글을 받는 동안에는 목록과 빈 상태 문구를 보여 주지 않는다', () => {
    renderBody({ isLoading: true, comments: [comment('c1', '댓글 내용')] });

    expect(screen.queryByText('댓글 내용')).not.toBeInTheDocument();
    expect(screen.queryByText('아직 댓글이 없습니다.')).not.toBeInTheDocument();
  });

  it('댓글이 없으면 빈 상태 문구를 보여 준다', () => {
    renderBody();
    expect(screen.getByText('아직 댓글이 없습니다.')).toBeInTheDocument();
  });

  it('댓글 목록을 보여 준다', () => {
    renderBody({ comments: [comment('c1', '첫 댓글'), comment('c2', '두 번째 댓글')] });

    expect(screen.getByText('첫 댓글')).toBeInTheDocument();
    expect(screen.getByText('두 번째 댓글')).toBeInTheDocument();
    expect(screen.queryByText('아직 댓글이 없습니다.')).not.toBeInTheDocument();
  });
});
