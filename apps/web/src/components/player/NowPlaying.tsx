'use client';

import { MusicProvider } from '@repo/dto/values';
import useMusicActions from '@/hooks/useMusicActions';
import { usePlayerNavigation } from '@/hooks/player/usePlayerNavigation';
import { usePlayerStore } from '@/stores';

import Image from 'next/image';
import type { MusicResponseDto as Music } from '@repo/dto';
import { Box, Plus } from 'lucide-react';
import { DEFAULT_IMAGES } from '@/constants';
import Button from '@/ui/Button';
import Slider from '@/ui/Slider';
import TickerText from '@/ui/TickerText';
import { formatMs, formatMsInWords } from '@/utils';
import NowPlayingControlsStatic from './NowPlayingControlsStatic';
import { PlaybackProvider, usePlaybackProgress, usePlaybackRefs } from './PlaybackProvider';
import styles from './NowPlaying.module.css';

export default function NowPlaying() {
  const { currentMusic, isPlaying, isPrevAvailable, isNextAvailable, onTogglePlay, onPrev, onNext } = usePlayerNavigation();

  const volume = usePlayerStore((s) => s.volume);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const playError = usePlayerStore((s) => s.playError);
  const setPlayError = usePlayerStore((s) => s.setPlayError);

  const { openWriteModal, addToArchive } = useMusicActions();

  const isPlayable = Boolean(currentMusic);
  const isYouTube = currentMusic?.provider === MusicProvider.YOUTUBE;

  const clearPlayError = () => setPlayError(null);

  const safeTogglePlay = () => {
    if (!isPlayable) return;
    clearPlayError();
    onTogglePlay();
  };

  const safePrev = () => {
    if (!isPrevAvailable) return;
    clearPlayError();
    onPrev();
  };

  const safeNext = () => {
    if (!isNextAvailable) return;
    clearPlayError();
    onNext();
  };

  const currentMusics = currentMusic ? [currentMusic] : [];

  return (
    <div className={styles.nowPlaying}>
      <h2 className={styles.heading}>Now Playing</h2>

      <PlaybackProvider>
        <NowPlayingCoverPlayback currentMusic={currentMusic} isYouTube={isYouTube} />
        <NowPlayingMetaActions
          currentMusic={currentMusic}
          playError={playError}
          onPost={() => void openWriteModal(currentMusics)}
          onSave={() => void addToArchive(currentMusics)}
        />
        <NowPlayingProgressTick currentMusic={currentMusic} />
      </PlaybackProvider>

      <NowPlayingControlsStatic
        enabled={Boolean(currentMusic)}
        isPlaying={isPlaying}
        canPrev={isPrevAvailable}
        canNext={isNextAvailable}
        onClearPlayError={clearPlayError}
        onTogglePlay={safeTogglePlay}
        onPrev={safePrev}
        onNext={safeNext}
        volume={volume}
        onVolumeChange={setVolume}
      />
    </div>
  );
}

type NowPlayingCoverPlaybackProps = {
  currentMusic: Music | null;
  isYouTube: boolean;
};

function NowPlayingCoverPlayback({ currentMusic, isYouTube }: NowPlayingCoverPlaybackProps) {
  const { containerRef } = usePlaybackRefs();

  return (
    <div className={styles.cover}>
      <div className={styles.video} data-shown={isYouTube}>
        <div ref={isYouTube ? (containerRef ?? undefined) : undefined} className={styles.videoMount} />
      </div>

      <Image
        src={currentMusic?.albumCoverUrl || DEFAULT_IMAGES.ALBUM}
        alt={currentMusic?.title ?? '현재 재생 음악 없음'}
        fill
        sizes="220px"
        className={styles.coverImage}
        data-shown={Boolean(currentMusic) && !isYouTube}
      />

      {!currentMusic && <span className={styles.noMusic}>No Music</span>}
    </div>
  );
}

type NowPlayingMetaActionsProps = {
  currentMusic: Music | null;
  playError: string | null;

  onPost: () => void;
  onSave: () => void;
};

function NowPlayingMetaActions({ currentMusic, playError, onPost, onSave }: NowPlayingMetaActionsProps) {
  const isEnabled = Boolean(currentMusic);

  return (
    <>
      <div className={styles.meta}>
        {currentMusic ? (
          <>
            <TickerText text={currentMusic.title} className={styles.title} />
            <TickerText text={currentMusic.artistName} className={styles.artist} />
          </>
        ) : (
          <>
            <p className={styles.empty}>재생 중인 음악이 없습니다.</p>
            <p className={styles.emptyHint}>피드/검색에서 음악을 선택해보세요.</p>
          </>
        )}
      </div>

      {isEnabled && playError ? <div className={styles.error}>{playError}</div> : null}

      {isEnabled && (
        <div className={styles.actions}>
          <Button variant="secondary" size="sm" onClick={onSave} title="보관함에 추가">
            <Box />
            저장
          </Button>

          <Button size="sm" onClick={onPost} title="추천 글 작성">
            <Plus />
            추천
          </Button>
        </div>
      )}
    </>
  );
}

type NowPlayingProgressTickProps = {
  currentMusic: Music | null;
};

function NowPlayingProgressTick({ currentMusic }: NowPlayingProgressTickProps) {
  const { positionMs, durationMs: rawDurationMs } = usePlaybackProgress();
  const { seekToMs } = usePlaybackRefs();

  const isEnabled = Boolean(currentMusic);

  const durationMs = !currentMusic ? 0 : rawDurationMs > 0 ? rawDurationMs : currentMusic.durationMs;

  const currentText = formatMs(positionMs);
  const durationText = formatMs(durationMs);

  return (
    <div className={styles.progress} data-enabled={isEnabled}>
      <Slider
        value={positionMs}
        max={durationMs}
        step={1000}
        aria-label="재생 위치"
        valueText={`${formatMsInWords(positionMs)} / ${formatMsInWords(durationMs)}`}
        onCommit={seekToMs}
        disabled={!isEnabled || durationMs <= 0}
        className={styles.slider}
      />
      <div className={styles.times}>
        <span>{isEnabled ? currentText : '0:00'}</span>
        <span>{isEnabled ? durationText : '0:00'}</span>
      </div>
    </div>
  );
}
