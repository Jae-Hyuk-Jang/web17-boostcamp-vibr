'use client';

import Avatar from '@/ui/Avatar';
import LoadingSpinner from '@/ui/LoadingSpinner';
import StateMessage from '@/ui/StateMessage';
import { formatRelativeTime } from '@/utils';
import type { usePostCommentThread } from '@/hooks/post-detail/usePostCommentThread';
import { usePostDetail } from '@/services/cache/post';
import styles from './PostDetailBody.module.css';

type Props = {
  postId: string;
  commentThread: ReturnType<typeof usePostCommentThread>;
};

export default function PostDetailBody({ postId, commentThread }: Props) {
  const { data: post } = usePostDetail(postId);
  const { comments, isLoading: isCommentsLoading } = commentThread;

  return (
    <div className={styles.body}>
      {/* 게시글을 받는 동안에는 본문 자리를 비워 둔다(빈 작성자를 그리지 않는다) */}
      {post && (
        <>
          <div className={styles.row}>
            <Avatar src={post.author.profileImgUrl} alt="" size="sm" />
            <div className={styles.text}>
              <p className={styles.name}>{post.author.nickname}</p>
              <p className={`${styles.content} ${styles.postContent}`}>{post.content}</p>
            </div>
          </div>

          <div className={styles.divider} />
        </>
      )}

      <div className={styles.comments}>
        {isCommentsLoading ? (
          <LoadingSpinner />
        ) : comments.length > 0 ? (
          comments.map((c) => (
            <div key={c.id} className={styles.row}>
              <Avatar src={c.author.profileImgUrl} alt="" size="sm" />
              <div className={`${styles.text} ${styles.commentText}`}>
                <p className={`${styles.name} ${styles.commentName}`}>{c.author.nickname}</p>
                <span className={styles.time}>{formatRelativeTime(c.createdAt)}</span>
                <p className={`${styles.content} ${styles.commentContent}`}>{c.content}</p>
              </div>
            </div>
          ))
        ) : (
          <StateMessage title="아직 댓글이 없습니다." description="첫 번째 댓글을 남겨보세요!" />
        )}
      </div>
    </div>
  );
}
