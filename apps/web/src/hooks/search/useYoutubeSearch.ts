'use client';

import useDebouncedValue from '@/hooks/useDebouncedValue';
import { YOUTUBE_SEARCH } from '@/constants';
import { SearchStatus } from '@/hooks/search/search.types';
import { useYoutubeSearchQuery } from '@/queries/music';

type Options = {
  query: string;
  enabled?: boolean;
  debounceMs?: number;
  minQueryLength?: number;
};

/**
 * 검색 화면이 쓰는 YouTube 영상 검색 상태. 입력을 잠시 기다렸다가(디바운스) 앞뒤 공백을 지우고, 최소 글자 수를 넘을 때만 검색한다.
 * 검색 요청과 결과 캐시는 queries/music.ts에 있다.
 */
export default function useYoutubeSearch({
  query,
  enabled = true,
  debounceMs = YOUTUBE_SEARCH.DEBOUNCE_MS,
  minQueryLength = YOUTUBE_SEARCH.MIN_QUERY_LENGTH,
}: Options) {
  const debounced = useDebouncedValue(query, debounceMs);
  const trimmedQuery = debounced.trim();
  const isFetchable = enabled && trimmedQuery.length > 0 && trimmedQuery.length >= minQueryLength;

  const { data: results = [], isPending, isError, error } = useYoutubeSearchQuery({ query: trimmedQuery, enabled: isFetchable });

  const status: SearchStatus = !isFetchable ? 'idle' : isPending ? 'loading' : isError ? 'error' : results.length > 0 ? 'success' : 'empty';
  // 요청 함수가 응답 코드에 맞춘 한국어 문구로 실패를 알린다(api/youtube/searchVideos.ts)
  const errorMessage = status === 'error' ? (error?.message ?? null) : null;

  return { status, results, errorMessage, trimmedQuery };
}
