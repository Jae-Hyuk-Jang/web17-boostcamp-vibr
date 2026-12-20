import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { FeedShelfDto, FeedShelfItemDto } from '@repo/dto';

import { getFeedShelfPage, getFeedShelves } from '@/services/api/internal/feed';
import { feedKeys } from '@/services/cache/queryKeys';
import { cursorPageOptions } from '@/utils/cursorPage';

/*
 * 홈 피드를 읽는 훅. 피드는 읽기만 한다.
 * 피드에 보이는 값을 바꾸는 변경(플레이리스트 수정, 게시글 삭제, 팔로우)은 그 변경 훅이 feedKeys.all을 무효화한다.
 */

/** 홈 선반 목록. 선반 순서와 대상은 서버가 정한 그대로 쓴다. 선반마다 첫 페이지가 들어 있다 */
export const useFeedShelves = () => useQuery({ queryKey: feedKeys.shelves(), queryFn: getFeedShelves });

/** 반응 기록 id가 같은 카드는 처음 것만 남긴다 */
const uniqueByReactionId = (items: FeedShelfItemDto[]) => {
  const seen = new Set<string>();
  return items.filter(({ reactionId }) => !seen.has(reactionId) && seen.add(reactionId));
};

/**
 * 선반 하나의 카드. 선반 목록이 준 첫 페이지로 시작해 따로 받지 않고, 끝까지 넘기면 그 다음부터 이어 받는다.
 * 다시 받을 때(무효화, 창으로 돌아옴)는 받아 둔 페이지를 모두 새로 받으므로 넘겨 둔 자리가 그대로 남는다.
 * "지금 인기"는 페이지를 받는 사이에 순위가 바뀌어 받은 카드가 다시 올 수 있어 처음 것만 남긴다.
 */
export const useFeedShelf = (shelf: FeedShelfDto) =>
  useInfiniteQuery({
    queryKey: feedKeys.shelf(shelf.key),
    queryFn: ({ pageParam }) => getFeedShelfPage(shelf.key, pageParam),
    ...cursorPageOptions,
    initialData: { pages: [{ items: shelf.items, nextCursor: shelf.nextCursor }], pageParams: [undefined] },
    select: (data) => uniqueByReactionId(data.pages.flatMap((page) => page.items)),
  });
