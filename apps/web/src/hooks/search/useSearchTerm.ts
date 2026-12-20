'use client';

import useDebouncedValue from '@/hooks/useDebouncedValue';
import type { SearchStatus } from '@/hooks/search/search.types';

type Options = {
  query: string;
  enabled: boolean;
  debounceMs: number;
  minQueryLength: number;
};

type QueryState = { isPending: boolean; isError: boolean; resultCount: number };

/**
 * 검색 훅 셋(곡, 영상, 사용자)이 함께 쓰는 검색어 규칙. 입력을 잠시 기다렸다가(디바운스) 앞뒤 공백을 지우고,
 * 최소 글자 수를 넘을 때만 검색하게 한다. statusOf는 조회 결과로 화면에 보일 상태를 정한다.
 */
export default function useSearchTerm({ query, enabled, debounceMs, minQueryLength }: Options) {
  const trimmedQuery = useDebouncedValue(query, debounceMs).trim();
  const isFetchable = enabled && trimmedQuery.length > 0 && trimmedQuery.length >= minQueryLength;

  /** 받은 결과가 있으면 다시 받기나 다음 페이지가 실패해도 결과를 보여 준다. 오류는 보여 줄 결과가 없을 때만이다 */
  const statusOf = ({ isPending, isError, resultCount }: QueryState): SearchStatus => {
    if (!isFetchable) return 'idle';
    if (isPending) return 'loading';
    if (resultCount > 0) return 'success';
    return isError ? 'error' : 'empty';
  };

  return { trimmedQuery, isFetchable, statusOf };
}
