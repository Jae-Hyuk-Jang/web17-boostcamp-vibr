'use client';

import { useDebouncedValue } from '@/hooks';
import { ITUNES_SEARCH } from '@/constants';
import { SearchStatus } from '@/hooks/search/search.types';
import { useUserSearchQuery } from '@/queries/user';

type Options = {
  query: string;
  enabled?: boolean;
  debounceMs?: number;
  minQueryLength?: number;
};

/**
 * 검색 화면이 쓰는 사용자 검색 상태. 입력을 잠시 기다렸다가(디바운스) 앞뒤 공백을 지우고, 최소 글자 수를 넘을 때만 검색한다.
 * 검색 요청과 결과 캐시는 queries/user.ts에 있다.
 */
export default function useUserSearch({
  query,
  enabled = true,
  debounceMs = ITUNES_SEARCH.DEBOUNCE_MS,
  minQueryLength = ITUNES_SEARCH.MIN_QUERY_LENGTH,
}: Options) {
  const debounced = useDebouncedValue(query, debounceMs);
  const trimmedQuery = debounced.trim();
  const isFetchable = enabled && trimmedQuery.length > 0 && trimmedQuery.length >= minQueryLength;

  const { data, isPending, isError, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = useUserSearchQuery({
    query: trimmedQuery,
    enabled: isFetchable,
  });

  const items = data?.pages.flatMap((p) => p.items) ?? [];

  // 받은 결과가 하나라도 있으면 다음 페이지만 실패해도 그 결과를 보여 준다. 오류는 보여 줄 결과가 없을 때만이다
  const status: SearchStatus = !isFetchable ? 'idle' : isPending ? 'loading' : items.length > 0 ? 'success' : isError ? 'error' : 'empty';

  // 요청 실패의 기술 문구("Request failed with status code 500")를 화면에 보이지 않는다
  const errorMessage = status === 'error' ? '사용자를 검색하지 못했습니다.' : null;

  return {
    status,
    results: items,
    errorMessage,
    trimmedQuery,
    hasNext: Boolean(hasNextPage),
    isLoadingMore: isFetchingNextPage,
    isLoadMoreError: isFetchNextPageError,
    loadMore: () => void fetchNextPage(),
  };
}
