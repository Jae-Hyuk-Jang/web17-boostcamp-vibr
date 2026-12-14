import { fireEvent, render, screen } from '@testing-library/react';

import PostDetailCommentComposer from './PostDetailCommentComposer';
import type { PostCommentThread } from '@/hooks';

const COMMENT_PLACEHOLDER = '댓글 달기... (Enter 전송 / Shift+Enter 줄바꿈)';

const thread = (overrides: Partial<PostCommentThread> = {}): PostCommentThread => ({
  comments: [],
  isLoading: false,
  isAuthenticated: true,
  draft: '',
  setDraft: jest.fn(),
  submit: jest.fn(),
  isSubmitting: false,
  ...overrides,
});

const renderComposer = (overrides: Partial<PostCommentThread> = {}) => {
  const commentThread = thread(overrides);
  render(<PostDetailCommentComposer commentThread={commentThread} />);
  return commentThread;
};

describe('PostDetailCommentComposer', () => {
  it('로그인하지 않았으면 안내 문구를 보여 주고 입력창을 끈다', () => {
    renderComposer({ isAuthenticated: false });

    expect(screen.getByPlaceholderText('로그인 후 댓글을 작성할 수 있어요.')).toBeDisabled();
  });

  it('입력하면 입력 중인 댓글을 바꾼다', () => {
    const { setDraft } = renderComposer();

    fireEvent.change(screen.getByPlaceholderText(COMMENT_PLACEHOLDER), { target: { value: '새 댓글' } });

    expect(setDraft).toHaveBeenCalledWith('새 댓글');
  });

  it('비어 있으면 전송 버튼을 끈다', () => {
    renderComposer({ draft: '   ' });
    expect(screen.getByTitle('전송')).toBeDisabled();
  });

  it('보내는 중이면 전송 버튼과 입력창을 끈다', () => {
    renderComposer({ draft: '댓글', isSubmitting: true });

    expect(screen.getByTitle('전송')).toBeDisabled();
    expect(screen.getByPlaceholderText(COMMENT_PLACEHOLDER)).toBeDisabled();
  });

  it('전송 버튼이나 Enter로 보내고, Shift+Enter로는 보내지 않는다', () => {
    const { submit } = renderComposer({ draft: '댓글' });
    const input = screen.getByPlaceholderText(COMMENT_PLACEHOLDER);

    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
    expect(submit).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.click(screen.getByTitle('전송'));
    expect(submit).toHaveBeenCalledTimes(2);
  });
});
