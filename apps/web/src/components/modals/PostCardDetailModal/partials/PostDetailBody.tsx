'use client';

import Image from 'next/image';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { DEFAULT_IMAGES, EMPTY_POST } from '@/constants';
import { coalesceImageSrc, formatRelativeTime } from '@/utils';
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
  const nickname = author.nickname;
  const profileImg = coalesceImageSrc(author.profileImgUrl, DEFAULT_IMAGES.PROFILE);

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-6">
      <div className="flex space-x-3">
        <Image
          src={profileImg}
          alt={nickname}
          width={36}
          height={36}
          className="w-9 h-9 rounded-full border border-primary/20 object-cover shrink-0"
        />
        <div className="text-sm min-w-0">
          <p className="font-bold text-primary mb-1">{nickname}</p>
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
              <Image
                src={coalesceImageSrc(c.author.profileImgUrl, DEFAULT_IMAGES.PROFILE)}
                alt={c.author.nickname}
                width={36}
                height={36}
                className="w-9 h-9 rounded-full border border-primary/10 object-cover shrink-0"
              />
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
          <div className="py-10 text-center">
            <p className="text-sm text-gray-400 font-bold">아직 댓글이 없습니다.</p>
            <p className="text-xs text-gray-400 mt-1">첫 번째 댓글을 남겨보세요!</p>
          </div>
        )}
      </div>
    </div>
  );
}
