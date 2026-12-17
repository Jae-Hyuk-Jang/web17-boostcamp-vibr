'use client';

import { useState } from 'react';
import { toast } from 'react-toastify';
import type { PostResponseDto as Post } from '@repo/dto';
import { PLAYLIST_DESCRIPTION_MAX_LENGTH } from '@repo/dto/values';

import { useUpdatePostContent } from '@/queries/post';
import Button from '@/ui/Button';
import TextField from '@/ui/TextField';
import { getLengthError } from '@/utils/textLength';

type Props = {
  post: Post;
  /** 저장했거나 취소했을 때 부른다. 이때 폼을 치운다 */
  onClose: () => void;
};

/** 게시글 본문을 고치는 폼. 고치기 시작할 때 그린다 */
export default function PostDetailEditForm({ post, onClose }: Props) {
  const { mutateAsync: updatePostContent, isPending } = useUpdatePostContent();
  const [content, setContent] = useState(post.content);
  const error = getLengthError(content, { max: PLAYLIST_DESCRIPTION_MAX_LENGTH });

  const handleSave = async () => {
    try {
      await updatePostContent({ postId: post.id, playlistId: post.playlist.id, content });
    } catch {
      return; // 실패 알림은 공용 오류 처리가 띄운다. 고치던 본문은 그대로 둔다
    }
    toast.success('게시글을 수정했습니다.');
    onClose();
  };

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <TextField label="게시글 본문" isLabelHidden rows={10} value={content} onChange={setContent} error={error} />
      <div className="flex justify-end gap-2 mt-4">
        <Button variant="secondary" size="sm" onClick={onClose}>
          취소
        </Button>
        <Button size="sm" onClick={() => void handleSave()} disabled={content === post.content || Boolean(error)} isLoading={isPending}>
          저장
        </Button>
      </div>
    </div>
  );
}
