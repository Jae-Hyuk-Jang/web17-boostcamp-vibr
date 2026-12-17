/** 커서로 이어 받는 목록의 한 페이지. 무한 스크롤 캐시(useInfiniteQuery)가 이 모양으로 쌓인다 */
export type CursorPage<TItem> = {
  items: TItem[];
  hasNext: boolean;
  nextCursor?: string;
};

/**
 * 커서로 이어 받는 목록의 공통 옵션. 첫 페이지는 커서 없이 받고, 다음 페이지가 있을 때만 받은 커서로 이어 받는다.
 * useInfiniteQuery({ queryKey, queryFn, ...cursorPageOptions })로 쓴다.
 */
export const cursorPageOptions = {
  initialPageParam: undefined as string | undefined,
  getNextPageParam: (lastPage: CursorPage<unknown>) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
};
