import { useInfiniteQuery } from '@tanstack/react-query';
import type { CursorPageDto, SearchUserDto } from '@repo/dto';

import { searchUsers } from '@/services/api/internal/user';
import { userKeys } from '@/services/cache/queryKeys';
import { cursorPageOptions } from '@/utils/cursorPage';

/** 사용자 검색 한 페이지의 개수 */
const USER_SEARCH_PAGE_SIZE = 10;

/**
 * 사용자 검색 결과 캐시의 한 페이지. 팔로우를 바꾸면 services/cache/follow.ts가 이 모양 그대로 검색 결과의 팔로우 여부를 고친다.
 * 모양을 바꾸면 그쪽도 함께 맞춰야 하므로, 두 곳이 이 타입 하나를 쓴다.
 */
export type UserSearchPage = CursorPageDto<SearchUserDto>;

/** 닉네임 검색 결과(커서 기반 무한 스크롤). 검색어는 앞뒤 공백을 지운 값을 받는다 */
export const useUserSearchQuery = ({ query, enabled }: { query: string; enabled: boolean }) =>
  useInfiniteQuery({
    queryKey: userKeys.search(query),
    queryFn: ({ pageParam }: { pageParam: string | undefined }): Promise<UserSearchPage> => searchUsers(query, pageParam, USER_SEARCH_PAGE_SIZE),
    ...cursorPageOptions,
    enabled,
  });
