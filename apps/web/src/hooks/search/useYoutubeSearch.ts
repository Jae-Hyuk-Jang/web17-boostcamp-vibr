'use client';

import { YOUTUBE_SEARCH } from '@/constants';
import type { SearchOptions } from '@/hooks/search/search.types';
import useSearchTerm from '@/hooks/search/useSearchTerm';
import { useYoutubeSearchQuery } from '@/services/cache/music';

/** 검색 화면이 쓰는 YouTube 영상 검색 상태. 검색어 규칙은 useSearchTerm, 검색 요청과 결과 캐시는 services/cache/music.ts에 있다 */
export default function useYoutubeSearch({
  query,
  enabled = true,
  debounceMs = YOUTUBE_SEARCH.DEBOUNCE_MS,
  minQueryLength = YOUTUBE_SEARCH.MIN_QUERY_LENGTH,
}: SearchOptions) {
  const { trimmedQuery, isFetchable, statusOf } = useSearchTerm({ query, enabled, debounceMs, minQueryLength });
  const { data: results = [], isPending, isError, error } = useYoutubeSearchQuery({ query: trimmedQuery, enabled: isFetchable });

  const status = statusOf({ isPending, isError, resultCount: results.length });
  // 요청 함수가 응답 코드에 맞춘 한국어 문구로 실패를 알린다(services/api/youtube/searchVideos.ts)
  const errorMessage = status === 'error' ? (error?.message ?? null) : null;

  return { status, results, errorMessage, trimmedQuery };
}
