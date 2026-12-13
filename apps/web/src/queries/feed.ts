import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { FeedShelfKey } from '@repo/dto/values';

import { getFeedShelfPage, getFeedShelves } from '@/api/internal/feed';
import { feedKeys } from '@/queryKeys';

/*
 * 홈 피드를 읽는 훅. 피드는 읽기만 한다.
 * 피드에 보이는 값을 바꾸는 변경(플레이리스트 수정, 게시글 삭제, 팔로우)은 그 변경 훅이 feedKeys.all을 무효화한다.
 */

/** 홈 선반 목록. 선반 순서와 대상은 서버가 정한 그대로 쓴다 */
export const useFeedShelves = () => useQuery({ queryKey: feedKeys.shelves(), queryFn: getFeedShelves });

/**
 * 선반 하나를 startCursor 다음부터 이어 불러온 페이지들. 첫 페이지는 선반 목록 응답에 들어 있어 여기서 받지 않는다.
 * 키에 startCursor가 들어 있어, 선반 목록을 다시 받아 첫 페이지가 바뀌면 이어 불러온 페이지도 새로 시작한다.
 */
export const useFeedShelfMore = (shelf: FeedShelfKey, startCursor: string | undefined, enabled: boolean) =>
  useInfiniteQuery({
    queryKey: feedKeys.shelfMore(shelf, startCursor),
    queryFn: ({ pageParam }) => getFeedShelfPage(shelf, pageParam),
    initialPageParam: startCursor,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled,
  });
