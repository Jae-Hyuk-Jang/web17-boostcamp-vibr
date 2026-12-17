'use client';

import { MusicProvider } from '@repo/dto/values';
import useMusicActions from '@/hooks/useMusicActions';
import { usePlayerNavigation } from '@/hooks/player/usePlayerNavigation';
import { usePlayerStore } from '@/stores';

import { NowPlayingCoverPlayback, NowPlayingProgressTick, NowPlayingMetaActions, NowPlayingControlsStatic, PlaybackProvider } from './index';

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
    <div className="p-4 py-8 border-b-2 border-primary">
      <h2 className="text-xs font-bold text-accent-pink tracking-widest uppercase mb-4 text-center">Now Playing</h2>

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
