'use client';

import { useRef, useState, type TouchEvent } from 'react';
import type { MusicResponseDto as Music, PostResponseDto as Post } from '@repo/dto';
import { clamp, coalesceImageSrc } from '@/utils';
import { DEFAULT_IMAGES } from '@/constants';
import { usePlayerStore } from '@/stores';

// 놓은 뒤 넘어가는 시간. PostMedia.module.css의 트랙 transition과 같게 둔다
const SLIDE_MS = 250;
// 이보다 덜 움직이면 누른 것으로 본다
const TAP_SLOP_PX = 5;
// 사진 폭의 이만큼보다 더 밀어야 넘어간다
const SWIPE_RATIO = 0.3;

type Args = {
  post: Post;
};

/** 게시글 사진 넘기기. 0번째는 게시글 표지, 그 뒤로 곡마다 한 장이고, 버튼과 손가락으로 넘긴다 */
export function usePostMedia({ post }: Args) {
  const currentMusicId = usePlayerStore((s) => s.currentMusic?.id ?? null);
  const isPlayingGlobal = usePlayerStore((s) => s.isPlaying);

  const [activeIndex, setActiveIndex] = useState(0);
  // 손가락을 따라 움직인 거리와, 놓은 뒤 넘어가는 중인지
  const [dragOffset, setDragOffset] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const touchStartX = useRef(0);

  const totalLength = post.musics.length + 1;
  const isMulti = totalLength > 1;
  const isCoverPage = activeIndex === 0;
  const hasPrev = activeIndex > 0;
  const hasNext = activeIndex < totalLength - 1;

  const activeMusic: Music | null = isCoverPage ? null : (post.musics[activeIndex - 1] ?? null);

  // 0번째는 무조건 커버이미지. 빈 문자열이면 기본 이미지
  const coverUrl = coalesceImageSrc(activeMusic?.albumCoverUrl ?? post.coverImgUrl, DEFAULT_IMAGES.ALBUM);

  // 넘기는 동안 양옆에 보이는 사진
  const slideUrl = (index: number) => (index === 0 ? post.coverImgUrl : post.musics[index - 1]?.albumCoverUrl || post.coverImgUrl) || '';
  const prevUrl = hasPrev ? slideUrl(activeIndex - 1) : '';
  const nextUrl = hasNext ? slideUrl(activeIndex + 1) : '';

  const isActivePlaying = Boolean(activeMusic && isPlayingGlobal && currentMusicId === activeMusic.id);

  const move = (step: number) => setActiveIndex((i) => clamp(i + step, 0, totalLength - 1));
  const prev = () => move(-1);
  const next = () => move(1);

  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    if (!isMulti || isTransitioning) return;
    touchStartX.current = e.touches[0]?.clientX ?? 0;
  };

  const handleTouchMove = (e: TouchEvent<HTMLElement>) => {
    if (!isMulti || isTransitioning) return;
    const delta = (e.touches[0]?.clientX ?? 0) - touchStartX.current;
    // 처음과 끝에서는 그 너머로 끌리지 않는다
    if ((!hasPrev && delta > 0) || (!hasNext && delta < 0)) return;
    setDragOffset(delta);
  };

  const handleTouchEnd = (e: TouchEvent<HTMLElement>) => {
    if (!isMulti) return;
    const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    if (Math.abs(delta) < TAP_SLOP_PX) {
      setDragOffset(0);
      return;
    }

    const width = e.currentTarget.offsetWidth;
    const threshold = width * SWIPE_RATIO;
    const step = delta < -threshold && hasNext ? 1 : delta > threshold && hasPrev ? -1 : 0;
    // 넘어갈 쪽 끝까지(덜 밀었으면 제자리로) 미끄러진 뒤에 보이는 사진을 바꾼다
    setIsTransitioning(true);
    setDragOffset(-step * width);
    setTimeout(() => {
      move(step);
      setDragOffset(0);
      setIsTransitioning(false);
    }, SLIDE_MS);
  };

  return {
    isMulti,
    isCoverPage,
    hasPrev,
    hasNext,
    activeMusic,
    coverUrl,
    prevUrl,
    nextUrl,
    isActivePlaying,
    prev,
    next,
    dragOffset,
    isTransitioning,
    swipeHandlers: { onTouchStart: handleTouchStart, onTouchMove: handleTouchMove, onTouchEnd: handleTouchEnd },
  };
}
