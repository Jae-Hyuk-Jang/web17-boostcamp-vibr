'use client';

import { memo, useState } from 'react';
import { AlertTriangle, Box, Plus, Search as SearchIcon } from 'lucide-react';
import type { MusicResponseDto as Music } from '@repo/dto';

import FilterTabs from '@/ui/FilterTabs';
import LoadingSpinner from '@/ui/LoadingSpinner';
import LoadMore from '@/ui/LoadMore';
import SearchField from '@/ui/SearchField';
import StateMessage from '@/ui/StateMessage';
import AlbumCover from '@/ui/AlbumCover';
import Button from '@/ui/Button';
import ListRow from '@/ui/ListRow';
import UserSearchResults from './UserSearchResults';

import { getHintMessage } from '@/utils';
import useItunesSearch from '@/hooks/search/useItunesSearch';
import useUserSearch from '@/hooks/search/useUserSearch';
import useYoutubeSearch from '@/hooks/search/useYoutubeSearch';
import type { ContentSearchMode, SearchMode } from '@/hooks/search/search.types';
import useMusicActions from '@/hooks/useMusicActions';
import { useAuthMe } from '@/hooks/useAuthMe';
import styles from './Search.module.css';

const SEARCH_MODES = [
  { value: 'music', label: '음원' },
  { value: 'user', label: '사용자' },
  { value: 'video', label: '유튜브' },
] as const;

type SearchProps = { enabled?: boolean };

export default function Search({ enabled = true }: SearchProps) {
  const { userId, isAuthenticated } = useAuthMe();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<SearchMode>('music');

  const itunes = useItunesSearch({ query, enabled: enabled && mode === 'music' });
  const users = useUserSearch({ query, enabled: enabled && mode === 'user' });
  const videos = useYoutubeSearch({ query, enabled: enabled && mode === 'video' });
  const active = mode === 'user' ? users : mode === 'video' ? videos : itunes;

  const renderBody = () => {
    if (active.status === 'idle')
      return <StateMessage icon={SearchIcon} title={getHintMessage(active.trimmedQuery) ?? '새로운 음악이나 사용자를 찾아보세요'} />;
    if (active.status === 'loading') return <LoadingSpinner />;
    if (active.status === 'error') {
      return <StateMessage icon={AlertTriangle} title={active.errorMessage ?? '검색 중 오류가 발생했습니다.'} />;
    }
    if (active.status === 'empty') return <StateMessage icon={SearchIcon} title="검색 결과가 없습니다." />;

    if (mode === 'music') return <MusicSearchResults mode={mode} items={itunes.results} />;
    if (mode === 'video') return <MusicSearchResults mode={mode} items={videos.results} />;

    return (
      <>
        <UserSearchResults users={users.results} meId={userId} isAuthenticated={isAuthenticated} />
        <LoadMore
          hasNextPage={users.hasNextPage}
          isFetching={users.isFetchingNextPage}
          isError={users.isFetchNextPageError}
          onLoadMore={() => void users.fetchNextPage()}
        />
      </>
    );
  };

  return (
    <div className={styles.search}>
      <div className={styles.field}>
        <SearchField value={query} onChange={setQuery} placeholder="음악 검색, 사용자 검색" />
      </div>

      <FilterTabs label="검색 대상" options={SEARCH_MODES} value={mode} onChange={setMode} />
      <div className={styles.body}>{renderBody()}</div>
    </div>
  );
}

type MusicSearchResultsProps = {
  mode: ContentSearchMode;
  items: Music[];
};

// React Compiler가 켜져 있어도 남기는 memo. 검색창에 글자를 칠 때마다 부모(Search)가 다시 그리는데,
// 이 목록은 부모의 그리기 함수 안에서 만들어져 컴파일러가 캐시하지 못한다. 결과가 그대로면 항목을 다시 그리지 않는다
const MusicSearchResults = memo(function MusicSearchResults({ mode, items }: MusicSearchResultsProps) {
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <TrackItem key={`${mode}-${item.id}`} mode={mode} item={item} />
      ))}
    </ul>
  );
});

interface TrackItemProps {
  mode: ContentSearchMode;
  item: Music;
}

function TrackItem({ mode, item }: TrackItemProps) {
  /** 재생 / 작성 모달 / 보관함 선택 */
  const { addMusicToPlayer, openWriteModal, addToArchive } = useMusicActions();

  const isVideo = mode === 'video';

  return (
    <ListRow
      media={<AlbumCover src={item.albumCoverUrl} size={isVideo ? 'wide' : 'lg'} />}
      title={item.title}
      subtitle={item.artistName}
      actionTitle="재생"
      onClick={() => void addMusicToPlayer(item)}
      after={
        <>
          <Button variant="secondary" size="icon-sm" onClick={() => void addToArchive([item])} aria-label="보관함에 추가">
            <Box />
          </Button>
          <Button variant="secondary" size="icon-sm" onClick={() => void openWriteModal([item])} aria-label="추천 글 작성">
            <Plus />
          </Button>
        </>
      }
    />
  );
}
