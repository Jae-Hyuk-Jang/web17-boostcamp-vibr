'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { MusicResponseDto as Music } from '@repo/dto';

import { PostDetailActions, PostDetailBody, PostDetailCommentComposer, PostDetailEditForm, PostHeader, PostMedia } from '@/components/post';
import { usePostCommentThread } from '@/hooks/post/usePostCommentThread';
import { usePostDetailMobileRedirect } from '@/hooks/post/usePostDetailMobileRedirect';
import usePostDetailUxLog from '@/hooks/post/usePostDetailUxLog';
import { useAuthMe } from '@/hooks/useAuthMe';
import useIsMobile from '@/hooks/useIsMobile';
import { usePostDetail } from '@/queries/post';
import { MODAL_TYPES, useModalProps, useModalStore, usePlayerStore } from '@/stores';
import LoadingSpinner from '@/ui/LoadingSpinner';
import MobileBottomSheet from '@/ui/MobileBottomSheet';
import ModalShell from '@/ui/ModalShell';
import StateMessage from '@/ui/StateMessage';

export default function PostCardDetailModal() {
  const modalProps = useModalProps(MODAL_TYPES.POST_DETAIL);
  if (!modalProps) return null;
  // 다른 게시글로 바뀌면 새로 마운트해, 입력 중인 댓글과 사용 기록을 그 게시글 것으로 새로 시작한다
  return <PostDetail key={modalProps.postId} postId={modalProps.postId} isInitiallyEditing={modalProps.initialIsEditing === true} />;
}

type Props = {
  postId: string;
  /** 목록에서 곧바로 편집으로 열었는지(PostCard의 수정 메뉴) */
  isInitiallyEditing: boolean;
};

/**
 * 넓은 화면에서는 사진과 댓글을 나란히, 좁은 화면에서는 댓글만 아래 시트로 보여 준다.
 * 댓글 목록과 입력 중인 댓글은 여기에 둬서, 창 폭이 바뀌어 둘이 서로 바뀌어도 쓰던 댓글이 남는다.
 */
function PostDetail({ postId, isInitiallyEditing }: Props) {
  const router = useRouter();
  const closeModal = useModalStore((s) => s.closeModal);
  const playMusic = usePlayerStore((s) => s.playMusic);
  const playAll = usePlayerStore((s) => s.playAll);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentMusicId = usePlayerStore((s) => s.currentMusic?.id ?? null);
  const { userId } = useAuthMe();
  const isMobile = useIsMobile();
  const { data: post, isPending, refetch } = usePostDetail(postId);
  const commentThread = usePostCommentThread(postId);
  const [isEditing, setIsEditing] = useState(isInitiallyEditing);

  usePostDetailMobileRedirect(postId);

  // 모달이 열린 동안 재생한 곡을 기록하고, 모달이 사라질 때 보낸다
  const musics = post?.musics;
  const postMusicIds = (musics ?? []).map((m) => m.id);
  const { recordPlayedMusic } = usePostDetailUxLog({ postId, userId, isPlaying, currentMusicId, postMusicIds });

  const handlePlay = (music: Music) => {
    recordPlayedMusic(music.id);
    playMusic(music);
  };

  const handlePlayAll = () => {
    const firstMusic = musics?.[0];
    if (!musics || !firstMusic) return;
    playAll(musics);
    recordPlayedMusic(firstMusic.id);
  };

  const handleUserClick = (authorId: string) => {
    closeModal();
    router.push(`/profile/${authorId}`);
  };

  if (isMobile) {
    return (
      <MobileBottomSheet isOpen title="댓글" onClose={closeModal} className="h-[90dvh]">
        <PostDetailBody postId={postId} commentThread={commentThread} />
        <PostDetailCommentComposer commentThread={commentThread} />
      </MobileBottomSheet>
    );
  }

  const isOwner = userId === post?.author.id;

  return (
    <ModalShell onClose={closeModal} ariaLabel="게시글 상세" size="xl">
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {isPending ? (
          <LoadingSpinner label="게시글을 불러오는 중..." />
        ) : post ? (
          <PostMedia post={post} variant="modal" onPlay={handlePlay} onPlayAll={handlePlayAll} />
        ) : (
          // 이미 보여 주던 게시글이 있으면 다시 받기가 실패해도 그 게시글을 둔다
          <div className="flex-1 bg-gray-4">
            <StateMessage title="게시글을 불러오지 못했습니다." onRetry={() => void refetch()} />
          </div>
        )}

        <div className="w-full md:w-105 flex flex-col bg-white border-l-2 border-primary flex-1 min-h-0">
          {/* 받는 동안에는 머리를 그리지 않는다(빈 글을 그리면 작성일이 1970년으로 나온다) */}
          {post && (
            <div className="mt-4 px-4 py-2 border-b-2 border-primary/10">
              <PostHeader post={post} isOwner={isOwner} onUserClick={handleUserClick} onEditPost={() => setIsEditing(true)} isDeletable={false} />
            </div>
          )}

          {isEditing && post ? (
            <PostDetailEditForm post={post} onClose={() => setIsEditing(false)} />
          ) : (
            <PostDetailBody postId={postId} commentThread={commentThread} />
          )}
          <PostDetailActions postId={postId} />
          <PostDetailCommentComposer commentThread={commentThread} />
        </div>
      </div>
    </ModalShell>
  );
}
