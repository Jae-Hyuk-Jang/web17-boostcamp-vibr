'use client';

import { Heart, Send } from 'lucide-react';
import { copyPostLink } from '@/utils/postLink';

import { useAuthMe } from '@/hooks/auth/client';
import { usePostDetail, useTogglePostLike } from '@/queries/post';

type Props = {
  postId: string;
};

export default function PostDetailActions({ postId }: Props) {
  const { isAuthenticated } = useAuthMe();
  // 좋아요 상태는 게시글 상세 캐시의 값이다. 카드에서 바꾼 좋아요도 여기에 그대로 보인다
  const { post } = usePostDetail({ enabled: true, postId });
  const { toggleLike: onToggleLike, isPending: isSubmitting } = useTogglePostLike(postId);
  const isLiked = post?.isLiked ?? false;
  const likeCount = post?.likeCount ?? 0;

  return (
    <div className="p-4 border-t-2 border-primary/10 bg-gray-4/30 shrink-0">
      <div className="flex items-center space-x-4">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleLike();
          }}
          disabled={!isAuthenticated || isSubmitting}
          title={isAuthenticated ? '좋아요' : '로그인 후 사용 가능'}
          className="disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Heart
            className={[
              'w-7 h-7 transition-colors',
              isLiked ? 'text-accent-pink fill-accent-pink' : 'text-primary hover:text-accent-pink hover:fill-accent-pink',
            ].join(' ')}
          />
        </button>

        {/* 좋아요한 사람 목록은 게시글 카드의 좋아요 수에서 연다. 모달 위에 모달을 또 띄우지 않는다 */}
        <span className="font-black text-sm text-primary">좋아요 {likeCount}개</span>

        <button onClick={() => void copyPostLink(postId)} aria-label="링크 복사" className="font-black text-sm text-primary hover:underline">
          <Send />
        </button>
      </div>
    </div>
  );
}
