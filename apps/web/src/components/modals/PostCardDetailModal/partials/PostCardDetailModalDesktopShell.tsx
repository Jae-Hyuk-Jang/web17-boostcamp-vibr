'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import type { MusicResponseDto as Music } from '@repo/dto';
import { PostHeader, PostMedia } from '@/components/post';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ModalShell from '@/components/ui/ModalShell';
import { useAuthMe } from '@/hooks/auth/client';
import { useInlineEditField, type PostCommentThread } from '@/hooks';
import { usePostDetail, useUpdatePostContent } from '@/queries/post';
import { EMPTY_POST } from '@/constants';
import PostDetailBody from './PostDetailBody';
import PostDetailActions from './PostDetailActions';
import PostDetailCommentComposer from './PostDetailCommentComposer';
import PostDetailEditForm from './PostDetailEditForm';

type Props = {
  postId: string;
  /** 목록에서 곧바로 편집으로 열었는지(PostCard의 수정 메뉴) */
  isInitiallyEditing: boolean;
  commentThread: PostCommentThread;
  onClose: () => void;
  onPlay: (music: Music) => void;
  onPlayAll: () => void;
  onOpenLikedUsers: () => void;
};

export default function PostCardDetailModalDesktopShell({
  postId,
  isInitiallyEditing,
  commentThread,
  onClose,
  onPlay,
  onPlayAll,
  onOpenLikedUsers,
}: Props) {
  const router = useRouter();
  const { userId } = useAuthMe();
  const { post, isLoading, error } = usePostDetail({ enabled: true, postId });
  const updatePostContent = useUpdatePostContent();
  const shownPost = post ?? EMPTY_POST;
  const isOwner = userId === post?.author.id;

  // 편집할 본문은 게시글 상세 캐시의 값이다
  const editing = useInlineEditField<string>({
    initialSeed: isInitiallyEditing ? (post?.content ?? '') : undefined,
    // 캐시 반영과 실패 알림은 useUpdatePostContent가 맡는다. 실패하면 편집 모드를 유지한다
    onCommit: async (next) => {
      if (!post) return;
      await updatePostContent.mutateAsync({ postId, playlistId: post.playlist.id, content: next });
      toast.success('게시글을 수정했습니다.');
    },
  });

  return (
    <ModalShell
      onClose={onClose}
      ariaLabel="게시글 상세"
      className="hidden lg:flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
    >
      <div className="bg-white w-full max-w-5xl h-full max-h-[85vh] rounded-2xl border-2 border-primary shadow-2xl flex flex-col md:flex-row overflow-hidden animate-scale-up">
        {isLoading ? (
          <LoadingSpinner />
        ) : error ? (
          <div className="flex-1 flex items-center justify-center bg-gray-4">
            <div className="text-sm font-bold text-gray-500">{error}</div>
          </div>
        ) : (
          <PostMedia post={shownPost} variant="modal" onPlay={onPlay} onPlayAll={onPlayAll} />
        )}

        <div className="w-full md:w-105 flex flex-col bg-white border-l-2 border-primary flex-1 min-h-0">
          <div className="mt-4 px-4 py-2 border-b-2 border-primary/10">
            <PostHeader
              post={shownPost}
              isOwner={isOwner}
              onUserClick={() => router.push(`/profile/${shownPost.author.id}`)}
              onEditPost={isOwner ? () => editing.startEdit(shownPost.content) : undefined}
              onDeletePost={isOwner ? onClose : undefined}
            />
          </div>

          {editing.isEditing ? (
            <PostDetailEditForm editing={editing} originalContent={shownPost.content} />
          ) : (
            <PostDetailBody postId={postId} commentThread={commentThread} />
          )}
          <PostDetailActions postId={postId} onOpenLikedUsers={onOpenLikedUsers} />
          <PostDetailCommentComposer commentThread={commentThread} />
        </div>
      </div>
    </ModalShell>
  );
}
