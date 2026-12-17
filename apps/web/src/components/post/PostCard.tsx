'use client';

import { useCallback } from 'react';

import { PostHeader, PostMedia, PostActions, PostContentPreview } from './index';
import type { MusicResponseDto as Music, PostResponseDto as Post } from '@repo/dto';

import { usePostCacheSync, useTogglePostLike } from '@/queries/post';
import { useAuthMe } from '@/hooks/auth/client';
import { useModalStore, MODAL_TYPES } from '@/stores';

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
  const { post: cachedPost } = usePostCacheSync(post.id, post);
  const { toggleLike, isPending: isLikePending } = useTogglePostLike(post.id);

  const isOwner = post.author.id === userId;

  const handleOpenDetail = useCallback(() => onOpenDetail(cachedPost), [onOpenDetail, cachedPost]);

  const handleToggleLike = useCallback(() => {
    if (isAuthenticated) toggleLike();
  }, [isAuthenticated, toggleLike]);

  const handleOpenLikedUsers = useCallback(() => {
    openModal(MODAL_TYPES.LIKED_USERS, { postId: post.id });
  }, [openModal, post.id]);

  const openEditPostModal = useCallback(() => {
    openModal(MODAL_TYPES.POST_DETAIL, { postId: post.id, initialIsEditing: true });
  }, [openModal, post.id]);

  return (
    <article onClick={handleOpenDetail} className="bg-white py-6 cursor-pointer">
      {/* 이미지 제외한 텍스트 섹션은 개별 패딩 적용 */}
      <div className="px-4 sm:px-6">
        <PostHeader post={post} isOwner={isOwner} onUserClick={onUserClick} onEditPost={isOwner ? openEditPostModal : undefined} />
      </div>

      <div className="xs:px-4 sm:px-6">
        <PostMedia post={post} variant="card" onPlay={onPlay} onPlayAll={onPlayAll} onClickContainer={handleOpenDetail} />
      </div>

      <div className="px-4 sm:px-6">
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
