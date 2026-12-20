'use client';

import Image from 'next/image';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { usePostMedia } from '@/hooks/post-card/usePostMedia';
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
};

// 이미지가 그려지는 폭. 카드는 프로필 피드(max-w-2xl) 안, 모달은 넓은 화면에서만 열리고 댓글 칸을 뺀 폭
const IMAGE_SIZES: Record<Variant, string> = {
  card: '(min-width: 768px) 672px, 100vw',
  modal: '600px',
};

export default function PostMedia({ post, variant, onPlay, onPlayAll }: Props) {
  const {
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
    swipeHandlers,
  } = usePostMedia({ post });

  const imageSizes = IMAGE_SIZES[variant];
  // 모달은 그림 전체를 보여 주고(contain) 빈 자리를 흐린 그림으로 채운다. 카드는 칸에 맞춰 자른다(cover)
  const fitClassName = variant === 'modal' ? styles.contain : styles.cover;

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
    // 카드에서 사진을 누르면 카드(article)가 상세를 연다
    <div className={styles.media} data-variant={variant} data-swipe-carousel {...swipeHandlers}>
      {/* [이전, 현재, 다음]을 나란히 두고 현재를 가운데로 옮긴다. 넘기는 동안에는 손가락을 따라 움직인다 */}
      {isMulti ? (
        <div className={styles.track} data-transitioning={isTransitioning} style={{ transform: `translateX(calc(-33.333% + ${dragOffset}px))` }}>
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
            {hasPrev && (
              <button type="button" onClick={handlePrev} className={`${styles.navButton} ${styles.navPrev}`} title="이전">
                <ChevronLeft className={styles.icon} />
              </button>
            )}
            {hasNext && (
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
