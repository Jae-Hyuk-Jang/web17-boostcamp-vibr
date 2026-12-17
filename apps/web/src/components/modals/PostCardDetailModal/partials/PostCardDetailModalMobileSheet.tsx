'use client';

import MobileBottomSheet from '@/components/ui/MobileBottomSheet';
import type { PostCommentThread } from '@/hooks';

import PostDetailBody from './PostDetailBody';
import PostDetailCommentComposer from './PostDetailCommentComposer';

type Props = {
  postId: string;
  commentThread: PostCommentThread;
  onClose: () => void;
};

/** 좁은 화면에서 보이는 게시글 상세. 댓글만 아래 시트로 보여 준다(넓은 화면은 PostCardDetailModalDesktopShell) */
export default function PostCardDetailModalMobileSheet({ postId, commentThread, onClose }: Props) {
  return (
    <MobileBottomSheet isOpen title="댓글" onClose={onClose} className="h-[90dvh]">
      <PostDetailBody postId={postId} commentThread={commentThread} />
      <PostDetailCommentComposer commentThread={commentThread} />
    </MobileBottomSheet>
  );
}
