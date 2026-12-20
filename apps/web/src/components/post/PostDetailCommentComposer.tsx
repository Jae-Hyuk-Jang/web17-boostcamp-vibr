'use client';

import { Send } from 'lucide-react';
import { COMMENT_MAX_LENGTH } from '@repo/dto/values';
import useAutoResizeTextarea from '@/hooks/useAutoResizeTextarea';
import useIsMobile from '@/hooks/useIsMobile';
import { handleEnterSubmitWithShiftNewline } from '@/utils';
import { getLengthError } from '@/utils/textLength';
import Button from '@/ui/Button';
import TextField from '@/ui/TextField';

import type { usePostCommentThread } from '@/hooks/post/usePostCommentThread';

type Props = {
  commentThread: ReturnType<typeof usePostCommentThread>;
};

export default function PostDetailCommentComposer({ commentThread }: Props) {
  const { isAuthenticated, isSubmitting, draft: value, setDraft: onChange, submit: onSubmit } = commentThread;

  const isMobile = useIsMobile();
  const textareaRef = useAutoResizeTextarea(value, { maxHeightPx: 120 });
  const error = getLengthError(value.trim(), { max: COMMENT_MAX_LENGTH });
  const isSubmitDisabled = !isAuthenticated || !value.trim() || Boolean(error);

  return (
    <div className="p-4 border-t-2 border-primary flex items-end gap-3 bg-white">
      <TextField
        ref={textareaRef}
        rows={1}
        label="댓글"
        isLabelHidden
        // 모바일 키보드에는 Shift가 없어 줄바꿈 안내가 맞지 않고, 16px 글자로는 한 줄에 들어가지 않아 빈 칸이 두 줄 높이가 된다
        placeholder={
          !isAuthenticated ? '로그인 후 댓글을 작성할 수 있어요.' : isMobile ? '댓글 달기...' : '댓글 달기... (Enter 전송 / Shift+Enter 줄바꿈)'
        }
        value={value}
        onChange={onChange}
        onKeyDown={(e) =>
          handleEnterSubmitWithShiftNewline(e, {
            onSubmit,
            disabled: isSubmitDisabled || isSubmitting,
          })
        }
        disabled={!isAuthenticated || isSubmitting}
        error={error}
        // 높이는 글에 맞춰 늘다가(useAutoResizeTextarea) 넘치면 안에서 스크롤한다. 여백을 줄여 전송 버튼과 높이를 맞춘다
        className="overflow-y-auto py-1.5"
      />

      <Button
        size="icon"
        onClick={() => onSubmit()}
        disabled={isSubmitDisabled}
        isLoading={isSubmitting}
        aria-label="전송"
        title={isAuthenticated ? '전송' : '로그인 후 사용 가능'}
      >
        <Send />
      </Button>
    </div>
  );
}
