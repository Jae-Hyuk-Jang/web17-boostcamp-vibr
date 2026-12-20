'use client';

import { Box, Pause, Play, Plus, SkipBack, SkipForward, ListPlus } from 'lucide-react';
import useMusicActions from '@/hooks/useMusicActions';
import { usePlayerNavigation } from '@/hooks/player/usePlayerNavigation';

import AlbumCover from '@/ui/AlbumCover';
import TickerText from '@/ui/TickerText';
import Button from '@/ui/Button';
import styles from './MiniPlayerBar.module.css';

interface MiniPlayerBarProps {
  onOpenQueue: () => void;
  onOpenFullPlayer: () => void;
}

export default function MiniPlayerBar({ onOpenQueue, onOpenFullPlayer }: MiniPlayerBarProps) {
  const { currentMusic, isPlaying, isPrevAvailable, isNextAvailable, onTogglePlay, onPrev, onNext } = usePlayerNavigation();

  const isPlayable = Boolean(currentMusic);

  /**
   * NOTE:
   * - 사용자의 로그인 유무를 체크한다.
   * - 사용자가 보관함 추가와 컨텐츠 생성 버튼을 누를 때 로그인 유무로 지원한다.
   * - 보관함을 누르면 로그인한 사용자 Id로 보관함 리스트 모달을 불러온다.
   */

  /** 보관함 추가와 컨텐츠 생성을 위한 함수  */
  const { openWriteModal, addToArchive } = useMusicActions();

  const handleTogglePlayClick = () => {
    if (!isPlayable) {
      return;
    }
    onTogglePlay();
  };

  const handlePrevClick = () => {
    if (!isPrevAvailable) {
      return;
    }
    onPrev();
  };

  const handleNextClick = () => {
    if (!isNextAvailable) {
      return;
    }
    onNext();
  };

  const handleOpenQueueClick = () => {
    onOpenQueue();
  };

  const currentMusics = currentMusic ? [currentMusic] : [];

  const queueTitle = '재생목록 보기';

  return (
    <section className={styles.bar}>
      <button type="button" onClick={onOpenFullPlayer} className={styles.open}>
        <AlbumCover src={currentMusic?.albumCoverUrl} />

        <div className={styles.info}>
          {currentMusic ? (
            <>
              <TickerText text={currentMusic.title} className={styles.title} />
              <TickerText text={currentMusic.artistName} className={styles.artist} />
            </>
          ) : (
            <>
              <p className={styles.title}>재생 중인 음악 없음</p>
              <p className={styles.artist}> </p>
            </>
          )}
        </div>
      </button>

      <div className={styles.controls}>
        <Button
          variant="ghost"
          size="icon"
          onClick={handlePrevClick}
          disabled={!isPrevAvailable}
          aria-label={isPrevAvailable ? '이전 곡' : '이전 곡 없음'}
        >
          <SkipBack />
        </Button>

        <Button
          size="icon"
          onClick={handleTogglePlayClick}
          disabled={!isPlayable}
          aria-label={!isPlayable ? '재생할 음악이 없습니다' : isPlaying ? '일시정지' : '재생'}
        >
          {isPlaying ? <Pause /> : <Play className={styles.playIcon} />}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={handleNextClick}
          disabled={!isNextAvailable}
          aria-label={isNextAvailable ? '다음 곡' : '다음 곡 없음'}
        >
          <SkipForward />
        </Button>

        {/* 재생목록 열기/닫기 */}
        <Button variant="ghost" size="icon" className={styles.queue} onClick={handleOpenQueueClick} aria-label={queueTitle}>
          <ListPlus />
        </Button>

        <Button variant="ghost" size="icon" className={styles.wide} onClick={() => void addToArchive(currentMusics)} aria-label="보관함에 추가">
          <Box />
        </Button>

        <Button variant="ghost" size="icon" className={styles.wide} onClick={() => void openWriteModal(currentMusics)} aria-label="추천 글 작성">
          <Plus />
        </Button>
      </div>
    </section>
  );
}
