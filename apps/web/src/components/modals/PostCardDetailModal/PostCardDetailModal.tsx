'use client';

import { useMemo, useState } from 'react';
import type { MusicResponseDto as Music } from '@repo/dto';
import { MODAL_TYPES, useModalProps, useModalStore, usePlayerStore } from '@/stores';
import { useAuthMe } from '@/hooks/auth/client';
import { usePostCommentThread, usePostDetailMobileRedirect, usePostDetailUxLog, useScrollLock } from '@/hooks';
import { usePostDetail } from '@/queries/post';
import { PostCardDetailModalMobileSheet, PostCardDetailModalDesktopShell, LikedUsersOverlay } from './partials';

export const PostCardDetailModal = () => {
  const modalProps = useModalProps(MODAL_TYPES.POST_DETAIL);
  if (!modalProps) return null;
  // 다른 게시글로 바뀌면 새로 마운트해, 입력 중인 댓글과 열린 목록, 사용 기록을 그 게시글 것으로 새로 시작한다
  return <PostDetailModalContent key={modalProps.postId} postId={modalProps.postId} isInitiallyEditing={modalProps.initialIsEditing === true} />;
};

type ContentProps = {
  postId: string;
  isInitiallyEditing: boolean;
};

/**
 * 서버 데이터는 하위 컴포넌트가 쿼리 훅으로 직접 읽는다. 여기에는 하위 컴포넌트끼리 나눠 쓰는 것만 둔다.
 * - 댓글 목록과 입력 중인 댓글: 모바일 시트와 데스크톱 화면이 함께 마운트돼 있어 둘이 같은 값을 쓴다
 * - 좋아요한 사람 목록이 열렸는지: 데스크톱 화면의 버튼이 열고, 그 바깥의 오버레이가 그린다
 * - 사용 기록: 재생 버튼이 기록하고, 모달이 사라질 때 보낸다
 */
function PostDetailModalContent({ postId, isInitiallyEditing }: ContentProps) {
  const closeModal = useModalStore((s) => s.closeModal);
  const playMusic = usePlayerStore((s) => s.playMusic);
  const playAll = usePlayerStore((s) => s.playAll);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentMusicId = usePlayerStore((s) => s.currentMusic?.id ?? null);
  const { userId } = useAuthMe();
  const { post } = usePostDetail({ enabled: true, postId });
  const [isLikedUsersOpen, setIsLikedUsersOpen] = useState(false);
  const commentThread = usePostCommentThread(postId);

  useScrollLock(true);
  usePostDetailMobileRedirect(postId);

  const musics = post?.musics;
  const postMusicIds = useMemo(() => (musics ?? []).map((m) => m.id), [musics]);
  const { recordPlayedMusic } = usePostDetailUxLog({ postId, userId, isPlaying, currentMusicId, postMusicIds });

  const handlePlay = (music: Music) => {
    recordPlayedMusic(music.id);
    playMusic(music);
  };

  const handlePlayAll = () => {
    const firstMusic = musics?.[0];
    if (!musics || !firstMusic) return;
    playAll(musics);
    // 모달이 열린 동안의 사용 기록(모달 전용이라 공통 전체 재생 동작에 넣지 않는다)
    recordPlayedMusic(firstMusic.id);
  };

  return (
    <>
      <PostCardDetailModalMobileSheet postId={postId} commentThread={commentThread} onClose={closeModal} />
      <PostCardDetailModalDesktopShell
        postId={postId}
        isInitiallyEditing={isInitiallyEditing}
        commentThread={commentThread}
        onClose={closeModal}
        onPlay={handlePlay}
        onPlayAll={handlePlayAll}
        onOpenLikedUsers={() => setIsLikedUsersOpen(true)}
      />
      {isLikedUsersOpen && <LikedUsersOverlay postId={postId} onClose={() => setIsLikedUsersOpen(false)} />}
    </>
  );
}
