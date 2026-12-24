import type { CursorPageDto } from '@repo/dto';

/**
 * 커서로 이어 받는 목록(서버 응답은 모두 CursorPageDto)의 공통 옵션. 첫 페이지는 커서 없이 받고,
 * 받은 페이지에 nextCursor가 있을 때만 그 커서로 이어 받는다. useInfiniteQuery({ queryKey, queryFn, ...cursorPageOptions })로 쓴다.
 */
export const cursorPageOptions = {
  initialPageParam: undefined as string | undefined,
  getNextPageParam: (lastPage: CursorPageDto<unknown>) => lastPage.nextCursor,
};
