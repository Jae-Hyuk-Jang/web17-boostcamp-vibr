'use client';

import { PostDetailView } from '@/components/post-detail';
import { MODAL_TYPES, useModalProps } from '@/stores';

export default function PostCardDetailModal() {
  const modalProps = useModalProps(MODAL_TYPES.POST_DETAIL);
  if (!modalProps) return null;
  // 다른 게시글로 바뀌면 새로 마운트해, 입력 중인 댓글과 사용 기록을 그 게시글 것으로 새로 시작한다
  return <PostDetailView key={modalProps.postId} postId={modalProps.postId} isInitiallyEditing={modalProps.initialIsEditing === true} />;
}
