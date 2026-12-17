'use client';

import { useMemo, useState } from 'react';
import { useItunesSearch, useUserSearch, useYoutubeSearch } from '@/hooks';
import { SearchMode } from '@/hooks/search/search.types';

export default function useSearchDrawer({ enabled }: { enabled: boolean }) {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<SearchMode>('music');

  const itunes = useItunesSearch({ query, enabled: enabled && mode === 'music' });
  const users = useUserSearch({ query, enabled: enabled && mode === 'user' });
  const videos = useYoutubeSearch({ query, enabled: enabled && mode === 'video' });

  const active = useMemo(() => (mode === 'user' ? users : mode === 'video' ? videos : itunes), [mode, users, itunes, videos]);

  return {
    query,
    setQuery,

    mode,
    setMode,

    itunes,
    users,
    videos,
    active,
  };
}
