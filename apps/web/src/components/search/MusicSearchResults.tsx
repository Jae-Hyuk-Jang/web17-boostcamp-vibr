'use client';

import { memo } from 'react';
import type { MusicResponseDto as Music } from '@repo/dto';
import TrackItem from './TrackItem';
import { ContentSearchMode } from '@/hooks/search/search.types';

type Props = {
  mode: ContentSearchMode;
  items: Music[];
};

function MusicSearchResults({ mode, items }: Props) {
  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <TrackItem key={`${mode}-${item.id}`} mode={mode} item={item} />
      ))}
    </ul>
  );
}

// React Compiler가 켜져 있어도 남기는 memo. 검색창에 글자를 칠 때마다 부모(SearchDrawerContent)가 다시 그리는데,
// 이 목록은 부모의 그리기 함수 안에서 만들어져 컴파일러가 캐시하지 못한다. 결과가 그대로면 항목을 다시 그리지 않는다
export default memo(MusicSearchResults);
