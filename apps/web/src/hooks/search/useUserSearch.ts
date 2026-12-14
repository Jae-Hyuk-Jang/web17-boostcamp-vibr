'use client';

import { useMemo } from 'react';
import type { SearchUserDto } from '@repo/dto';

import { useInfiniteScrollTrigger, useDebouncedValue } from '@/hooks';
import { ITUNES_SEARCH } from '@/constants';
import { SearchStatus } from '@/hooks/search/search.types';
import { useUserSearchQuery } from '@/queries/user';

type Options = {
  query: string;
  enabled?: boolean;
  debounceMs?: number;
  minQueryLength?: number;
};

type Result = {
  status: SearchStatus;
  results: SearchUserDto[];
  errorMessage: string | null;
  trimmedQuery: string;

  hasNext: boolean;
  isLoadingMore: boolean;
  ref: (node?: Element | null) => void;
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
}: Options): Result {
  const debounced = useDebouncedValue(query, debounceMs);
  const trimmedQuery = useMemo(() => debounced.trim(), [debounced]);
  const isFetchable = enabled && trimmedQuery.length > 0 && trimmedQuery.length >= minQueryLength;

  const {
    data,
    isPending,
    isError,
    error: queryError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useUserSearchQuery({ query: trimmedQuery, enabled: isFetchable });

  const ref = useInfiniteScrollTrigger({
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    fetchNextPage: () => {
      void fetchNextPage();
    },
  });

  const items = useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data]);

  const status: SearchStatus = useMemo(() => {
    if (!isFetchable) return 'idle';

    if (isPending) return 'loading';
    // 초기 로드가 실패해 보여줄 결과가 하나도 없는 경우에만 에러로 취급한다.
    // 이미 로드된 결과가 있는 상태에서 추가 로드(다음 페이지)만 실패한 경우는 기존 결과를 유지한다.
    if (isError && items.length === 0) return 'error';
    if (items.length === 0) return 'empty';
    return 'success';
  }, [isFetchable, isPending, isError, items.length]);

  const errorMessage = useMemo(() => {
    if (status !== 'error') return null;
    return queryError instanceof Error ? queryError.message : '검색 중 오류가 발생했습니다.';
  }, [status, queryError]);

  return {
    status,
    results: items,
    errorMessage,
    trimmedQuery,
    hasNext: Boolean(hasNextPage),
    isLoadingMore: isFetchingNextPage,
    ref,
  };
}
