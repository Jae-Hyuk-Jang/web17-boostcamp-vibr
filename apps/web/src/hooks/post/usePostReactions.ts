'use client';

import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuthMeQuery } from '@/hooks/auth/client/useAuthMeQuery';
import { useCreateComment, usePostComments, useTogglePostLike, type PostComment } from '@/queries/post';
import { postKeys } from '@/queryKeys';

type Options = {
  enabled: boolean;
  postId: string;

  /** 지금 보여 줄 좋아요 상태. 게시글 상세 캐시의 값을 그대로 넘긴다(이 훅이 따로 들고 있지 않는다) */
  isLiked: boolean;
  likeCount: number;

  /** 기본 5000ms */
  pollMs?: number;
};

type Result = {
  isAuthenticated: boolean;

  isLiked: boolean;
  likeCount: number;
  toggleLike: () => void;
  isSubmittingLike: boolean;

  comments: PostComment[];
  isCommentsLoading: boolean;

  commentText: string;
  setCommentText: (v: string) => void;
  submitComment: () => Promise<void>;
  isSubmittingComment: boolean;

  commentCount: number;

  refetchComments: () => Promise<void>;
};

export const getEffectivePollMs = (base: number) => {
  const isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
  if (isHidden) return Math.max(base * 6, 30000);
  return base;
};

/**
 * 게시글 상세 모달의 반응(좋아요·댓글) 화면 상태. 서버 데이터를 읽고 바꾸는 일은 queries/post.ts의 훅이 맡고,
 * 이 훅은 입력 중인 댓글과 폴링 간격처럼 화면에 딸린 상태만 다룬다.
 */
export default function usePostReactions({ enabled, postId, isLiked, likeCount, pollMs = 5000 }: Options): Result {
  const queryClient = useQueryClient();
  const { data: me, isSuccess: isAuthenticated } = useAuthMeQuery(enabled);

  const { toggleLike: togglePostLike, isPending: isSubmittingLike } = useTogglePostLike(postId);
  const createCommentMutation = useCreateComment();
  const isSubmittingComment = createCommentMutation.isPending;

  const [commentText, setCommentText] = useState('');

  // postId가 바뀔 때 이전 게시글에서 입력하던 텍스트가 남지 않도록 리셋
  useEffect(() => {
    setCommentText('');
  }, [postId]);

  const { data: comments = [], isLoading: isCommentsLoading } = usePostComments(postId, {
    enabled,
    // 입력 중이거나 전송 중이면 다시 받지 않는다
    refetchInterval: () => (commentText.trim().length > 0 || isSubmittingComment ? false : getEffectivePollMs(pollMs)),
  });

  const commentCount = comments.length;

  const refetchComments = useCallback(async () => {
    await queryClient.refetchQueries({ queryKey: postKeys.comments(postId) });
  }, [queryClient, postId]);

  const toggleLike = useCallback(() => {
    if (!isAuthenticated) return;
    togglePostLike();
  }, [isAuthenticated, togglePostLike]);

  const submitComment = useCallback(async () => {
    if (!isAuthenticated || !me) return;
    if (isSubmittingComment) return;

    const content = commentText.trim();
    if (!content) return;

    setCommentText('');

    try {
      await createCommentMutation.mutateAsync({ postId, content, author: me });
    } catch {
      // 목록 되돌리기와 실패 알림은 useCreateComment가 맡는다
    }
  }, [isAuthenticated, me, isSubmittingComment, commentText, createCommentMutation, postId]);

  return {
    isAuthenticated,

    isLiked,
    likeCount,
    toggleLike,
    isSubmittingLike,

    comments,
    isCommentsLoading,

    commentText,
    setCommentText,
    submitComment,
    isSubmittingComment,

    commentCount,
    refetchComments,
  };
}
