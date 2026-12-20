'use client';

import Avatar from '@/ui/Avatar';
import LoadingSpinner from '@/ui/LoadingSpinner';
import StateMessage from '@/ui/StateMessage';
import { formatRelativeTime } from '@/utils';
import type { usePostCommentThread } from '@/hooks/post/usePostCommentThread';
import { usePostDetail } from '@/queries/post';

type Props = {
  postId: string;
  commentThread: ReturnType<typeof usePostCommentThread>;
};

export default function PostDetailBody({ postId, commentThread }: Props) {
  const { data: post } = usePostDetail(postId);
  const { comments, isLoading: isCommentsLoading } = commentThread;

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6">
      {/* 게시글을 받는 동안에는 본문 자리를 비워 둔다(빈 작성자를 그리지 않는다) */}
      {post && (
        <>
          <div className="flex space-x-3">
            <Avatar src={post.author.profileImgUrl} alt="" size="sm" />
            <div className="text-sm min-w-0">
              <p className="font-bold text-primary mb-1">{post.author.nickname}</p>
              <p className="text-primary/80 leading-relaxed font-medium whitespace-pre-wrap">{post.content}</p>
            </div>
          </div>

          <div className="h-px bg-gray-100" />
        </>
      )}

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
