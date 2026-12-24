'use client';

import { useState } from 'react';
import type { MusicResponseDto as Music } from '@repo/dto';

import useItunesSearch from '@/hooks/search/useItunesSearch';
import useYoutubeSearch from '@/hooks/search/useYoutubeSearch';
import type { ContentSearchMode } from '@/hooks/search/search.types';
import { getHintMessage } from '@/utils';
import AlbumCover from '@/ui/AlbumCover';
import FilterTabs from '@/ui/FilterTabs';
import ListRow from '@/ui/ListRow';
import LoadingSpinner from '@/ui/LoadingSpinner';
import StateMessage from '@/ui/StateMessage';
import styles from './MusicPickerResults.module.css';

const SEARCH_MODES = [
  { value: 'music', label: '음원' },
  { value: 'video', label: '유튜브' },
] as const;

interface MusicPickerResultsProps {
  query: string;
  onSelect: (music: Music) => void;
}

/**
 * 곡을 골라 목록에 넣는 검색의 결과(글쓰기, 플레이리스트 상세). 입력칸은 쓰는 쪽이 SearchField로 그린다.
 * 고른 곡은 검색 결과 그대로 넘긴다. id를 바꾸거나 서버에 등록하는 일은 쓰는 쪽이 한다.
 */
export default function MusicPickerResults({ query, onSelect }: MusicPickerResultsProps) {
  const [mode, setMode] = useState<ContentSearchMode>('music');

  const itunes = useItunesSearch({ query, enabled: mode === 'music' });
  const videos = useYoutubeSearch({ query, enabled: mode === 'video' });
  const active = mode === 'video' ? videos : itunes;

  if (!query) return null;

  const hintMessage = getHintMessage(active.trimmedQuery);

  const renderResults = () => {
    if (active.status === 'idle') return hintMessage ? <StateMessage size="sm" title={hintMessage} /> : null;
    if (active.status === 'loading') return <LoadingSpinner hStyle={styles.loading} label="검색 중..." />;
    if (active.status === 'error') return <StateMessage size="sm" title={active.errorMessage ?? '검색 중 오류가 발생했습니다.'} />;
    if (active.status === 'empty') return <StateMessage size="sm" title="검색 결과가 없습니다." />;

    return (
      <ul className={styles.list}>
        {active.results.map((music) => (
          <ListRow
            key={music.id}
            media={<AlbumCover src={music.albumCoverUrl} />}
            title={music.title}
            subtitle={music.artistName}
            actionTitle="추가"
            onClick={() => onSelect(music)}
          />
        ))}
      </ul>
    );
  };

  return (
    <>
      <FilterTabs label="검색 대상" options={SEARCH_MODES} value={mode} onChange={setMode} />
      {renderResults()}
    </>
  );
}
