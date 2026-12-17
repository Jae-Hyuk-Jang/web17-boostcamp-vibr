'use client';

import { useCallback, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import type { MusicResponseDto as Music } from '@repo/dto';

import { PlaylistBriefItem } from '@/components/playlist';
import { useMusicActions, useOutsideMouseDown } from '@/hooks';
import { playlistDetailQuery, usePlaylists } from '@/queries/playlist';
import LoadingSpinner from '@/ui/LoadingSpinner';
import SearchField from '@/ui/SearchField';
import StateMessage from '@/ui/StateMessage';
import MusicPickerResults from './MusicPickerResults';

interface MusicPickerProps {
  /** 고른 곡(플레이리스트를 고르면 그 안의 곡 전부). 서버에 등록된 곡(DB id)만 넘긴다 */
  onAddMusics: (musics: Music[]) => void;
}

/** 글에 담을 곡 고르기. 입력칸을 누르면 아래에 내 플레이리스트가, 검색어를 쓰면 검색 결과가 열린다 */
export default function MusicPicker({ onAddMusics }: MusicPickerProps) {
  const { ensureMusicInDb } = useMusicActions();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useOutsideMouseDown(
    containerRef,
    isOpen,
    useCallback(() => setIsOpen(false), []),
  );

  const handleQueryChange = (next: string) => {
    setQuery(next);
    setIsOpen(true);
  };

  const addAndClose = (musics: Music[]) => {
    onAddMusics(musics);
    setQuery('');
    setIsOpen(false);
  };

  const handleSelectMusic = async (music: Music) => {
    const savedMusic = await ensureMusicInDb(music);
    // 등록하지 못했으면 검색을 그대로 둬, 같은 곡을 다시 고를 수 있게 한다
    if (savedMusic) addAndClose([savedMusic]);
  };

  return (
    <div ref={containerRef} className="relative mb-6">
      <label htmlFor="musicQuery" className="text-sm font-bold text-gray-1 mb-2 block">
        음악 검색
      </label>

      <SearchField
        id="musicQuery"
        placeholder="어떤 음악을 공유하고 싶나요?"
        value={query}
        onChange={handleQueryChange}
        onFocus={() => setIsOpen(true)}
      />

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border-2 border-primary rounded-xl shadow-lg max-h-60 overflow-y-auto overscroll-contain custom-scrollbar z-20 py-2">
          {query.trim() ? (
            <MusicPickerResults query={query} onSelect={(music) => void handleSelectMusic(music)} />
          ) : (
            <MyPlaylists onSelect={addAndClose} />
          )}
        </div>
      )}
    </div>
  );
}

/** 내 플레이리스트 목록. 고르면 그 안의 곡을 넘긴다 */
function MyPlaylists({ onSelect }: { onSelect: (musics: Music[]) => void }) {
  const queryClient = useQueryClient();
  const { data: playlists, isPending, refetch } = usePlaylists();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [hasDetailError, setHasDetailError] = useState(false);

  const handleSelect = async (playlistId: string) => {
    setLoadingId(playlistId);
    setHasDetailError(false);
    try {
      // 플레이리스트 상세 모달과 같은 캐시다. 방금 본 플레이리스트는 다시 받지 않는다
      const { musics } = await queryClient.ensureQueryData(playlistDetailQuery(playlistId));
      onSelect(musics);
    } catch {
      setHasDetailError(true);
    } finally {
      setLoadingId(null);
    }
  };

  const renderList = () => {
    if (isPending) return <LoadingSpinner hStyle="py-4" label="불러오는 중..." />;
    // 받지 못한 것을 "보관함이 비어있습니다"로 보여 주지 않는다
    if (!playlists) return <StateMessage size="sm" title="플레이리스트를 불러오지 못했습니다." onRetry={() => void refetch()} />;
    if (playlists.length === 0) return <StateMessage size="sm" title="보관함이 비어있습니다." />;

    return (
      <div className="space-y-1">
        {playlists.map((playlist) => (
          <PlaylistBriefItem
            key={playlist.id}
            brief={playlist}
            onSelect={(id) => void handleSelect(id)}
            busyLabel={loadingId === playlist.id ? '불러오는 중' : undefined}
          />
        ))}
      </div>
    );
  };

  return (
    <>
      <div className="px-4 py-2 flex items-center text-xs font-bold text-accent-cyan uppercase tracking-wider bg-gray-4/50 border-b border-gray-3 mb-1">
        <Sparkles className="w-3 h-3 mr-1" />
        추천 (내 플레이리스트)
      </div>
      {renderList()}
      {hasDetailError && <p className="px-4 py-2 text-[11px] text-gray-1">플레이리스트 상세를 불러오지 못했습니다.</p>}
    </>
  );
}
