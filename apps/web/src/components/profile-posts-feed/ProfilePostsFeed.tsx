'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { useProfilePosts } from '@/services/cache/profile';
import useIsMobile from '@/hooks/useIsMobile';
import useSwipeBack from '@/hooks/useSwipeBack';
import { useModalStore, MODAL_TYPES, usePlayerStore } from '@/stores';
import { PostCard } from '@/components/post-card';
import LoadingSpinner from '@/ui/LoadingSpinner';
import LoadMore from '@/ui/LoadMore';
import type { PostResponseDto as Post, MusicResponseDto as Music } from '@repo/dto';
import Button from '@/ui/Button';
import StateMessage from '@/ui/StateMessage';
import styles from './ProfilePostsFeed.module.css';

interface Props {
  userId: string;
  initialPostId?: string;
}

export default function ProfilePostsFeed({ userId, initialPostId }: Props) {
  const router = useRouter();
  const openModal = useModalStore((s) => s.openModal);
  const playMusic = usePlayerStore((s) => s.playMusic);
  const playAll = usePlayerStore((s) => s.playAll);

  const isMobile = useIsMobile();
  // 직전 폭. 마운트 직후(null)에는 비교할 값이 없다
  const prevIsMobileRef = useRef<boolean | null>(null);
  const didScrollRef = useRef(false);
  const { ref: pageRef, swipeHandlers } = useSwipeBack<HTMLDivElement>();

  const { data, isPending, isFetchNextPageError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useProfilePosts(userId);

  const items = data?.pages.flatMap((p) => p.items) ?? [];
  const isInitialLoading = isPending;

  // 초기 로드 완료 후 클릭했던 게시글로 스크롤
  useEffect(() => {
    if (isInitialLoading || didScrollRef.current || !initialPostId) return;
    didScrollRef.current = true;
    requestAnimationFrame(() => {
      const el = document.getElementById(`post-${initialPostId}`);
      el?.scrollIntoView({ block: 'start' });
    });
  }, [isInitialLoading, initialPostId]);

  // 화면이 데스크탑 크기로 커지면 프로필 페이지로 돌아가며 모달 열기
  useEffect(() => {
    const isPreviouslyMobile = prevIsMobileRef.current;
    prevIsMobileRef.current = isMobile;
    if (isPreviouslyMobile !== true || isMobile || !initialPostId) return;

    openModal(MODAL_TYPES.POST_DETAIL, { postId: initialPostId });
    router.replace(`/profile/${userId}`);
  }, [isMobile, userId, initialPostId, openModal, router]);

  const handlePlay = (music: Music) => playMusic(music);
  const handlePlayAll = (post: Post) => playAll(post.musics);
  const handleUserClick = (uid: string) => router.push(`/profile/${uid}`);
  const handleOpenDetail = (post: Post) => openModal(MODAL_TYPES.POST_DETAIL, { postId: post.id });

  return (
    // 오른쪽으로 밀어 프로필로 돌아간다
    <div ref={pageRef} className={styles.page} {...swipeHandlers}>
      <div className={styles.column}>
        <Button variant="ghost" className={styles.back} onClick={() => router.back()}>
          <ArrowLeft />
          프로필로 돌아가기
        </Button>

        {isInitialLoading ? (
          <LoadingSpinner />
        ) : (
          <div className={styles.posts}>
            {items.map((post) => (
              <div key={post.id} id={`post-${post.id}`} className={styles.post}>
                <PostCard
                  post={post}
                  onPlay={handlePlay}
                  onPlayAll={() => handlePlayAll(post)}
                  onUserClick={handleUserClick}
                  onOpenDetail={handleOpenDetail}
                />
              </div>
            ))}
          </div>
        )}

        {!isInitialLoading && !data && <StateMessage title="게시글을 불러오지 못했습니다." onRetry={() => void refetch()} />}
        <LoadMore hasNextPage={hasNextPage} isFetching={isFetchingNextPage} isError={isFetchNextPageError} onLoadMore={() => void fetchNextPage()} />
      </div>
    </div>
  );
}
