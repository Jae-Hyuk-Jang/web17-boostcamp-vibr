'use client';

import { useCallback, useRef, useState } from 'react';
import type { MusicResponseDto as Music } from '@repo/dto';

import { useMusicActions, useOutsideMouseDown, usePlaylistRecommendations } from '@/hooks';

import { PlaylistRecommendationSection } from './PlaylistSectionInner';

import { MusicPickerResults } from '@/components/search';
import SearchField from '@/components/ui/SearchField';

type Props = {
  /** 서버에 등록된 곡(DB id)만 넘긴다 */
  onAddMusics: (musics: Music[]) => void;
};

export const MusicSearch = ({ onAddMusics }: Props) => {
  const { ensureMusicInDb } = useMusicActions();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useOutsideMouseDown(
    containerRef,
    isSearchOpen,
    useCallback(() => setIsSearchOpen(false), []),
  );

  const hasQuery = searchQuery.trim().length > 0;
  const isRecommendEnabled = isSearchOpen && !hasQuery;

  const {
    status: playlistStatus,
    briefs,
    errorMessage: playlistError,
    selectedPlaylistId,
    refetch,
    selectPlaylist,
  } = usePlaylistRecommendations({ enabled: isRecommendEnabled });

  const handleQueryChange = (next: string) => {
    setSearchQuery(next);
    setIsSearchOpen(true);
  };

  const closeSearch = () => {
    setSearchQuery('');
    setIsSearchOpen(false);
  };

  const handleAddMusic = async (music: Music) => {
    const savedMusic = await ensureMusicInDb(music);
    // 등록하지 못했으면 검색을 그대로 둬, 같은 곡을 다시 고를 수 있게 한다
    if (!savedMusic) return;
    onAddMusics([savedMusic]);
    closeSearch();
  };

  const handleSelectPlaylist = async (playlistId: string) => {
    const detail = await selectPlaylist(playlistId);
    if (!detail) return;

    onAddMusics(detail.musics);
    closeSearch();
  };

  return (
    <div ref={containerRef} className="relative mb-6">
      <label htmlFor="musicQuery" className="text-sm font-bold text-gray-1 mb-2 block">
        음악 검색
      </label>

      <SearchField
        id="musicQuery"
        placeholder="어떤 음악을 공유하고 싶나요?"
        value={searchQuery}
        onChange={handleQueryChange}
        onFocus={() => setIsSearchOpen(true)}
      />

      {isSearchOpen ? (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border-2 border-primary rounded-xl shadow-lg max-h-60 overflow-y-auto overscroll-contain custom-scrollbar z-20 py-2">
          {hasQuery ? (
            <MusicPickerResults query={searchQuery} onSelect={(music) => void handleAddMusic(music)} />
          ) : (
            <PlaylistRecommendationSection
              status={playlistStatus}
              briefs={briefs}
              selectedPlaylistId={selectedPlaylistId}
              errorMessage={playlistError}
              onSelect={(id) => void handleSelectPlaylist(id)}
              onRetry={() => void refetch()}
            />
          )}
        </div>
      ) : null}
    </div>
  );
};
