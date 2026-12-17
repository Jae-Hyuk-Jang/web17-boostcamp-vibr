import { fireEvent, render, screen } from '@testing-library/react';
import type { PostResponseDto as Post } from '@repo/dto';

import PostActions from './PostActions';

jest.mock('react-toastify', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const post = (overrides: Partial<Post> = {}) => ({ id: 'post-1', isLiked: false, likeCount: 3, commentCount: 0, ...overrides }) as Post;

const renderActions = ({ likeCount = 3, disabledLike = false } = {}) => {
  const onClickLike = jest.fn();
  const onClickLikeCount = jest.fn();
  const onClickCard = jest.fn();
  render(
    // 카드 전체가 눌리면 상세가 열린다. 버튼을 누른 것이 카드까지 올라가지 않는지 본다
    <div onClick={onClickCard}>
      <PostActions post={post({ likeCount })} onClickLike={onClickLike} onClickLikeCount={onClickLikeCount} disabledLike={disabledLike} />
    </div>,
  );
  return { onClickLike, onClickLikeCount, onClickCard };
};

describe('PostActions', () => {
  it('하트를 누르면 좋아요만 바꾸고, 좋아요한 사람 목록은 열지 않는다', () => {
    const { onClickLike, onClickLikeCount, onClickCard } = renderActions();

    fireEvent.click(screen.getByTitle('좋아요'));

    expect(onClickLike).toHaveBeenCalledTimes(1);
    expect(onClickLikeCount).not.toHaveBeenCalled();
    expect(onClickCard).not.toHaveBeenCalled();
  });

  it('좋아요 수를 누르면 좋아요한 사람 목록을 열고, 좋아요는 바꾸지 않는다', () => {
    const { onClickLike, onClickLikeCount, onClickCard } = renderActions();

    fireEvent.click(screen.getByRole('button', { name: '좋아요 3개' }));

    expect(onClickLikeCount).toHaveBeenCalledTimes(1);
    expect(onClickLike).not.toHaveBeenCalled();
    expect(onClickCard).not.toHaveBeenCalled();
  });

  it('비로그인이라 하트가 꺼져 있어도 좋아요 수는 누를 수 있다', () => {
    const { onClickLikeCount } = renderActions({ disabledLike: true });

    expect(screen.getByTitle('로그인 후 사용 가능')).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: '좋아요 3개' }));

    expect(onClickLikeCount).toHaveBeenCalledTimes(1);
  });

  it('좋아요가 없으면 좋아요 수를 누를 수 없다', () => {
    renderActions({ likeCount: 0 });

    expect(screen.getByRole('button', { name: '좋아요 0개' })).toBeDisabled();
  });
});
