'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { usePostMedia } from '@/hooks/post/usePostMedia';
import type { MusicResponseDto as Music, PostResponseDto as Post } from '@repo/dto';
import TickerText from '@/ui/TickerText';
import styles from './PostMedia.module.css';

type Variant = 'card' | 'modal';

type Props = {
  post: Post;
  variant: Variant;

  onPlay: (music: Music) => void;
  /** 커버 페이지 재생 버튼: 게시글 전체 음악 재생 */
  onPlayAll?: () => void;

  /** 카드에서만: 컨테이너 클릭 시 상세 열기 */
  onClickContainer?: () => void;
};

// 이미지가 그려지는 폭. 카드는 프로필 피드(max-w-2xl) 안, 모달은 넓은 화면에서만 열리고 댓글 칸을 뺀 폭
const IMAGE_SIZES: Record<Variant, string> = {
  card: '(min-width: 768px) 672px, 100vw',
  modal: '600px',
};

export default function PostMedia({ post, variant, onPlay, onPlayAll, onClickContainer }: Props) {
  const { isMulti, activeMusic, coverUrl, isActivePlaying, prev, next, activeIndex, totalLength } = usePostMedia({ post });

  const imageSizes = IMAGE_SIZES[variant];
  // 모달은 그림 전체를 보여 주고(contain) 빈 자리를 흐린 그림으로 채운다. 카드는 칸에 맞춰 자른다(cover)
  const fitClassName = variant === 'modal' ? styles.contain : styles.cover;

  // 스와이프 캐러셀 상태
  const [dragOffset, setDragOffset] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const touchStartX = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const wasSwipeRef = useRef(false); // 스와이프였으면 click 방지

  // 인접 슬라이드 이미지 URL
  const getSlideUrl = (index: number) => {
    const i = ((index % totalLength) + totalLength) % totalLength;
    if (i === 0) return post.coverImgUrl || '';
    return post.musics[i - 1]?.albumCoverUrl || post.coverImgUrl || '';
  };
  const prevUrl = isMulti && activeIndex > 0 ? getSlideUrl(activeIndex - 1) : '';
  const nextUrl = isMulti && activeIndex < totalLength - 1 ? getSlideUrl(activeIndex + 1) : '';

  const handlePlay = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!activeMusic) return;
    onPlay(activeMusic);
  };

  const handlePlayAll = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onPlayAll?.();
  };

  const handlePrev = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    prev();
  };

  const handleNext = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    next();
  };

  const handleContainerClick = () => {
    if (wasSwipeRef.current) return;
    onClickContainer?.();
  };

  // 터치 스와이프
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!isMulti || isTransitioning) return;
    touchStartX.current = e.touches[0]?.clientX ?? 0;
    wasSwipeRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isMulti || isTransitioning) return;
    const delta = (e.touches[0]?.clientX ?? 0) - touchStartX.current;
    if (Math.abs(delta) > 5) wasSwipeRef.current = true;
    // 경계에서 해당 방향 스와이프 막기
    if (activeIndex <= 0 && delta > 0) return;
    if (activeIndex >= totalLength - 1 && delta < 0) return;
    setDragOffset(delta);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!isMulti) return;
    const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    const containerWidth = containerRef.current?.offsetWidth ?? 300;
    const threshold = containerWidth * 0.3;

    // 짧은 탭은 스와이프 처리 안 함
    if (Math.abs(delta) < 5) {
      setDragOffset(0);
      return;
    }

    setIsTransitioning(true);

    const isAtStart = activeIndex <= 0;
    const isAtEnd = activeIndex >= totalLength - 1;

    if (delta < -threshold && !isAtEnd) {
      // 왼쪽 스와이프 → 다음
      setDragOffset(-containerWidth);
      setTimeout(() => {
        next();
        setIsTransitioning(false);
        setDragOffset(0);
      }, 250);
    } else if (delta > threshold && !isAtStart) {
      // 오른쪽 스와이프 → 이전
      setDragOffset(containerWidth);
      setTimeout(() => {
        prev();
        setIsTransitioning(false);
        setDragOffset(0);
      }, 250);
    } else {
      // 임계값 미달 → 제자리 복귀
      setDragOffset(0);
      setTimeout(() => setIsTransitioning(false), 250);
    }
  };

  const isCoverPage = activeIndex === 0;

  // 트랙 스타일: [이전, 현재, 다음]을 나란히, translateX로 현재 이미지를 중앙에 표시
  const trackStyle: React.CSSProperties = {
    transform: `translateX(calc(-33.333% + ${dragOffset}px))`,
    transition: isTransitioning ? 'transform 0.25s ease-out' : 'none',
  };

  const sideImage = (src: string, alt: string) => (
    <>
      {variant === 'modal' && <Image src={src} alt="" aria-hidden fill sizes={imageSizes} className={styles.backdrop} />}
      <Image src={src} alt={alt} fill sizes={imageSizes} className={fitClassName} />
    </>
  );

  const activeImage = (
    <>
      {variant === 'modal' && <Image src={coverUrl} alt="" aria-hidden fill sizes={imageSizes} className={styles.backdrop} />}
      <Image src={coverUrl} alt={activeMusic?.title ?? 'cover'} fill sizes={imageSizes} className={`${fitClassName} ${styles.zoom}`} />
    </>
  );

  return (
    <div
      ref={containerRef}
      className={styles.media}
      data-variant={variant}
      data-swipe-carousel
      onClick={handleContainerClick}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* 이미지 슬라이드 트랙 */}
      {isMulti ? (
        <div className={styles.track} style={trackStyle}>
          <div className={styles.slide}>{prevUrl && sideImage(prevUrl, '이전')}</div>
          <div className={styles.slide}>{activeImage}</div>
          <div className={styles.slide}>{nextUrl && sideImage(nextUrl, '다음')}</div>
        </div>
      ) : (
        activeImage
      )}

      {/* 오버레이 (버튼, 배지, 음악 정보) */}
      <div className={styles.overlay}>
        {isCoverPage && post.musics.length > 0 && onPlayAll && (
          // 넓은 화면에서는 올렸을 때만 보인다
          <div className={styles.playLayer} data-reveal="hover">
            <button type="button" onClick={handlePlayAll} className={styles.playButton} title="전체 재생">
              <Play className={styles.playIcon} />
            </button>
          </div>
        )}
        {!isCoverPage && activeMusic && (
          <div className={styles.playLayer}>
            <button type="button" onClick={handlePlay} className={styles.playButton} title={isActivePlaying ? '일시정지' : '재생'}>
              {isActivePlaying ? <Pause className={styles.icon} /> : <Play className={styles.playIcon} />}
            </button>
          </div>
        )}
        {isMulti && (
          <>
            {activeIndex > 0 && (
              <button type="button" onClick={handlePrev} className={`${styles.navButton} ${styles.navPrev}`} title="이전">
                <ChevronLeft className={styles.icon} />
              </button>
            )}
            {activeIndex < totalLength - 1 && (
              <button type="button" onClick={handleNext} className={`${styles.navButton} ${styles.navNext}`} title="다음">
                <ChevronRight className={styles.icon} />
              </button>
            )}
          </>
        )}
      </div>

      {isMulti && <div className={styles.badge}>{post.musics.length}곡</div>}

      {isCoverPage && post.musics.length > 0 && onPlayAll ? (
        <div className={styles.info}>
          <span className={styles.infoTitle}>전체 재생</span>
          <p className={styles.infoSub}>{post.musics.length}곡</p>
        </div>
      ) : (
        activeMusic && (
          <div className={styles.info} data-page="track">
            <TickerText text={activeMusic.title} className={styles.infoTitle} />
            <TickerText text={activeMusic.artistName} className={styles.infoSub} />
          </div>
        )
      )}
    </div>
  );
}
