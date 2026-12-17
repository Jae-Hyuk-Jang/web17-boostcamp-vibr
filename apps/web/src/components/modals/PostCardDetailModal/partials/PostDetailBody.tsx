'use client';

import Avatar from '@/components/ui/Avatar';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import StateMessage from '@/components/ui/StateMessage';
import { EMPTY_POST } from '@/constants';
import { formatRelativeTime } from '@/utils';
import type { PostCommentThread } from '@/hooks';
import { usePostDetail } from '@/queries/post';

type Props = {
  postId: string;
  commentThread: PostCommentThread;
};

export default function PostDetailBody({ postId, commentThread }: Props) {
  const { post } = usePostDetail({ enabled: true, postId });
  const { comments, isLoading: isCommentsLoading } = commentThread;

  const { author, content } = post ?? EMPTY_POST;

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-6">
      <div className="flex space-x-3">
        <Avatar src={author.profileImgUrl} alt="" size="sm" />
        <div className="text-sm min-w-0">
          <p className="font-bold text-primary mb-1">{author.nickname}</p>
          <p className="text-primary/80 leading-relaxed font-medium whitespace-pre-wrap">{content}</p>
        </div>
      </div>

      <div className="h-px bg-gray-100" />

      <div className="space-y-6">
        {isCommentsLoading ? (
          <LoadingSpinner />
        ) : comments.length > 0 ? (
          comments.map((c) => (
            <div key={c.id} className="flex space-x-3">
              <Avatar src={c.author.profileImgUrl} alt="" size="sm" />
              <div className="flex-1 text-sm min-w-0">
                <p className="font-bold text-primary mb-1 inline-block mr-2">{c.author.nickname}</p>
                <span className="text-[10px] text-gray-400 font-bold">{formatRelativeTime(c.createdAt)}</span>
                <div className="mt-2">
                  <p className="text-primary/70 font-medium whitespace-pre-wrap wrap-break-word">{c.content}</p>
                </div>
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
