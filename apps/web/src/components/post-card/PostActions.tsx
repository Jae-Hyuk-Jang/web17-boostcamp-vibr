'use client';

import type { PostResponseDto } from '@repo/dto';
import { Heart, MessageCircle, Send } from 'lucide-react';
import { copyPostLink } from '@/utils/postLink';
import styles from './PostActions.module.css';

type Props = {
  post: PostResponseDto;
  onClickLike?: () => void;
  /** 좋아요 수를 누르면 좋아요한 사람 목록을 연다 */
  onClickLikeCount?: () => void;
  onClickComment?: () => void;

  /** 비로그인/요청 중 등 비활성화 */
  disabledLike?: boolean;
};

export default function PostActions({ post, onClickLike, onClickLikeCount, onClickComment, disabledLike = false }: Props) {
  const stop = (e: React.MouseEvent<HTMLButtonElement>) => e.stopPropagation();
  const isLiked = Boolean(post.isLiked);

  return (
    <div className={styles.actions}>
      <div className={styles.like} data-liked={isLiked}>
        <button
          type="button"
          onClick={(e) => {
            stop(e);
            onClickLike?.();
          }}
          disabled={disabledLike}
          className={styles.likeButton}
          title={disabledLike ? '로그인 후 사용 가능' : '좋아요'}
        >
          <Heart className={styles.icon} />
        </button>
        {/* 목록은 비로그인도 볼 수 있다. 아무도 누르지 않았으면 열 것이 없어 끈다 */}
        <button
          type="button"
          onClick={(e) => {
            stop(e);
            onClickLikeCount?.();
          }}
          disabled={post.likeCount === 0}
          className={styles.count}
          aria-label={`좋아요 ${post.likeCount}개`}
          title="좋아요한 사람 보기"
        >
          {post.likeCount}
        </button>
      </div>

      <button
        type="button"
        onClick={(e) => {
          stop(e);
          onClickComment?.();
        }}
        className={styles.comment}
        title="댓글"
      >
        <MessageCircle className={styles.icon} />
        <span className={styles.count}>{post.commentCount}</span>
      </button>

      <button
        type="button"
        onClick={(e) => {
          stop(e);
          void copyPostLink(post.id);
        }}
        className={styles.share}
        title="링크 복사"
      >
        <Send className={styles.icon} />
      </button>
    </div>
  );
}
