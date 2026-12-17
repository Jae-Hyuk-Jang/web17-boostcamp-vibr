import type { CursorPageDto } from '@repo/dto';

/**
 * limit + 1개를 조회한 결과를 한 페이지와 다음 커서로 나눈다.
 * limit + 1번째가 있을 때만 다음 페이지가 있으므로, 그때만 이 페이지의 마지막 항목으로 커서를 만든다.
 */
export const toCursorPage = <T>(
  fetched: T[],
  limit: number,
  toCursor: (last: T) => string,
): CursorPageDto<T> => {
  if (fetched.length <= limit) return { items: fetched };
  const items = fetched.slice(0, limit);
  return { items, nextCursor: toCursor(items[items.length - 1]!) };
};
