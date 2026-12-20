'use client';

import type { MusicResponseDto as Music, PostResponseDto as Post } from '@repo/dto';

import { usePostCacheSync, useTogglePostLike } from '@/queries/post';
import { useAuthMe } from '@/hooks/useAuthMe';
import { useModalStore, MODAL_TYPES } from '@/stores';
import Button from '@/ui/Button';
import PostActions from './PostActions';
import PostHeader from './PostHeader';
import PostMedia from './PostMedia';
import styles from './PostCard.module.css';

interface PostCardProps {
  post: Post;

  onPlay: (music: Music) => void;
  onPlayAll?: () => void;
  onUserClick: (userId: string) => void;
  onOpenDetail: (post: Post) => void;
}

export default function PostCard({ post, onPlay, onPlayAll, onUserClick, onOpenDetail }: PostCardProps) {
  const { userId, isAuthenticated } = useAuthMe();
  const openModal = useModalStore((s) => s.openModal);

  // 좋아요·댓글 수·본문은 게시글 상세 캐시를 그대로 보여 준다. 상세 모달 등 다른 곳에서 바꿔도 같은 값을 본다
  const { data: cachedPost } = usePostCacheSync(post.id, post);
  const { toggleLike, isPending: isLikePending } = useTogglePostLike(post.id);

  const isOwner = post.author.id === userId;

  const handleOpenDetail = () => onOpenDetail(cachedPost);

  const handleToggleLike = () => {
    if (isAuthenticated) toggleLike();
  };

  const handleOpenLikedUsers = () => {
    openModal(MODAL_TYPES.LIKED_USERS, { postId: post.id });
  };

  const openEditPostModal = () => {
    openModal(MODAL_TYPES.POST_DETAIL, { postId: post.id, initialIsEditing: true });
  };

  return (
    <article onClick={handleOpenDetail} className={styles.card}>
      <div className={styles.section}>
        <PostHeader post={post} isOwner={isOwner} onUserClick={onUserClick} onEditPost={isOwner ? openEditPostModal : undefined} />
      </div>

      <div className={styles.mediaSection}>
        <PostMedia post={post} variant="card" onPlay={onPlay} onPlayAll={onPlayAll} onClickContainer={handleOpenDetail} />
      </div>

      <div className={styles.footer}>
        <PostActions
          post={cachedPost}
          onClickLike={handleToggleLike}
          onClickLikeCount={handleOpenLikedUsers}
          onClickComment={handleOpenDetail}
          disabledLike={!isAuthenticated || isLikePending}
        />

        <PostContentPreview content={cachedPost.content} onClickMore={handleOpenDetail} />
      </div>
    </article>
  );
}

function PostContentPreview({ content, onClickMore }: { content: string; onClickMore: () => void }) {
  // 카드 전체도 상세를 여니, 더보기를 누른 것이 카드까지 올라가 두 번 열지 않게 한다
  const handleMore = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onClickMore();
  };

  return (
    <div className={styles.preview}>
      <p className={styles.previewText}>{content}</p>
      <Button variant="link" size="sm" onClick={handleMore}>
        더보기...
      </Button>
    </div>
  );
}
