'use client';

import { USER_SEARCH } from '@/constants';
import type { SearchOptions } from '@/hooks/search/search.types';
import useSearchTerm from '@/hooks/search/useSearchTerm';
import { useUserSearchQuery } from '@/services/cache/user';

/** 검색 화면이 쓰는 사용자 검색 상태. 검색어 규칙은 useSearchTerm, 검색 요청과 결과 캐시는 services/cache/user.ts에 있다 */
export default function useUserSearch({
  query,
  enabled = true,
  debounceMs = USER_SEARCH.DEBOUNCE_MS,
  minQueryLength = USER_SEARCH.MIN_QUERY_LENGTH,
}: SearchOptions) {
  const { trimmedQuery, isFetchable, statusOf } = useSearchTerm({ query, enabled, debounceMs, minQueryLength });
  const { data, isPending, isError, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = useUserSearchQuery({
    query: trimmedQuery,
    enabled: isFetchable,
  });

  const items = data?.pages.flatMap((p) => p.items) ?? [];
  const status = statusOf({ isPending, isError, resultCount: items.length });
  // 요청 실패의 기술 문구("Request failed with status code 500")를 화면에 보이지 않는다
  const errorMessage = status === 'error' ? '사용자를 검색하지 못했습니다.' : null;

  return { status, results: items, errorMessage, trimmedQuery, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage };
}
