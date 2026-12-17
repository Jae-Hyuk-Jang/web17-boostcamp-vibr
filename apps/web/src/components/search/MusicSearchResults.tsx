'use client';

import { memo } from 'react';
import type { MusicResponseDto as Music } from '@repo/dto';
import TrackItem from './TrackItem';
import { ContentSearchMode } from '@/hooks/search/search.types';

type Props = {
  mode: ContentSearchMode;
  items: Music[];
  isAuthenticated: boolean;
};

function MusicSearchResults({ mode, items, isAuthenticated }: Props) {
  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <TrackItem key={`${mode}-${item.id}`} mode={mode} item={item} isAuthenticated={isAuthenticated} />
      ))}
    </ul>
  );
}

export default memo(MusicSearchResults);
