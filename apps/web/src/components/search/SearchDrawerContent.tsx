'use client';

import { useState } from 'react';
import { AlertTriangle, Search } from 'lucide-react';

import FilterTabs from '@/ui/FilterTabs';
import LoadingSpinner from '@/ui/LoadingSpinner';
import LoadMore from '@/ui/LoadMore';
import SearchField from '@/ui/SearchField';
import StateMessage from '@/ui/StateMessage';
import MusicSearchResults from './MusicSearchResults';
import UserSearchResults from './UserSearchResults';

import { getHintMessage } from '@/utils';
import useItunesSearch from '@/hooks/search/useItunesSearch';
import useUserSearch from '@/hooks/search/useUserSearch';
import useYoutubeSearch from '@/hooks/search/useYoutubeSearch';
import type { SearchMode } from '@/hooks/search/search.types';
import { useAuthMe } from '@/hooks/useAuthMe';

const SEARCH_MODES = [
  { value: 'music', label: '음원' },
  { value: 'user', label: '사용자' },
  { value: 'video', label: '유튜브' },
] as const;

type Props = { enabled?: boolean };

export default function SearchDrawerContent({ enabled = true }: Props) {
  const { userId, isAuthenticated } = useAuthMe();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<SearchMode>('music');

  const itunes = useItunesSearch({ query, enabled: enabled && mode === 'music' });
  const users = useUserSearch({ query, enabled: enabled && mode === 'user' });
  const videos = useYoutubeSearch({ query, enabled: enabled && mode === 'video' });
  const active = mode === 'user' ? users : mode === 'video' ? videos : itunes;

  const renderBody = () => {
    if (active.status === 'idle')
      return <StateMessage icon={Search} title={getHintMessage(active.trimmedQuery) ?? '새로운 음악이나 사용자를 찾아보세요'} />;
    if (active.status === 'loading') return <LoadingSpinner />;
    if (active.status === 'error') {
      return <StateMessage icon={AlertTriangle} title={active.errorMessage ?? '검색 중 오류가 발생했습니다.'} />;
    }
    if (active.status === 'empty') return <StateMessage icon={Search} title="검색 결과가 없습니다." />;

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
    <div className="flex flex-col h-full">
      <div className="p-6">
        <SearchField value={query} onChange={setQuery} placeholder="음악 검색, 사용자 검색" />
      </div>

      <FilterTabs label="검색 대상" options={SEARCH_MODES} value={mode} onChange={setMode} />
      <div className="flex-1 overflow-y-auto p-2">{renderBody()}</div>
    </div>
  );
}
