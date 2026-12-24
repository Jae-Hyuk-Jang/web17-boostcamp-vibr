'use client';

import { useState } from 'react';
import { useAuthMeQuery } from '@/services/cache/auth';
import { useCreateComment, usePostComments } from '@/services/cache/post';

const COMMENT_REFETCH_INTERVAL_MS = 5000;

/**
 * 게시글 상세 모달의 댓글 목록과 입력 중인 댓글. 모달에 하나만 두고 모바일 시트와 데스크톱 화면이 함께 쓴다
 * (창 폭이 바뀌어 둘이 서로 바뀌어도 쓰던 댓글이 남는다).
 * 목록은 주기적으로 다시 받아 다른 사람의 댓글을 보여 주되, 입력 중이거나 보내는 중에는 받지 않는다. 보내는 동안 받으면
 * 서버에 아직 저장되지 않은 목록이 방금 넣은 댓글을 덮는다. 숨겨진 탭에서는 TanStack Query가 주기적으로 받지 않는다.
 */
export function usePostCommentThread(postId: string) {
  const { data: me } = useAuthMeQuery();
  const [draft, setDraft] = useState('');
  const { sendComment, isPending: isSubmitting } = useCreateComment(postId);

  const isWriting = draft.trim().length > 0;
  const { data: comments = [], isLoading } = usePostComments(postId, {
    enabled: true,
    refetchInterval: () => (isWriting || isSubmitting ? false : COMMENT_REFETCH_INTERVAL_MS),
  });

  const submit = () => {
    const content = draft.trim();
    if (!me || !content) return;
    // 목록에 먼저 넣기, 실패하면 되돌리기와 알림, 보내는 중에 다시 누른 것 막기는 useCreateComment가 맡는다.
    // 앞의 댓글을 보내는 중이라 보내지 않았으면 입력한 글을 그대로 둔다
    if (sendComment({ content, author: me })) setDraft('');
  };

  return { comments, isLoading, isAuthenticated: Boolean(me), draft, setDraft, submit, isSubmitting };
}
