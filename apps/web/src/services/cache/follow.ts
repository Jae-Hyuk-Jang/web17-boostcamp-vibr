import { useInfiniteQuery, useIsMutating, useMutation, useQueryClient, type InfiniteData, type QueryClient } from '@tanstack/react-query';
import type { CursorPageDto, FollowStateResDto, GetUserDto as Profile, UserDto, UserWithFollowStatusDto } from '@repo/dto';

import { addFollow, getFollowUsers, removeFollow } from '@/services/api/internal/follow';
import { authKeys, invalidationTargets, profileKeys, userKeys, type FollowListType } from '@/services/cache/queryKeys';
import { invalidateTargets } from '@/services/cache/invalidateTargets';
import { cursorPageOptions } from '@/utils/cursorPage';
import type { UserSearchPage } from './user';

/** 화면은 팔로우 목록의 종류를 여기서 가져온다(정의는 키를 만드는 queryKeys.ts에 있다) */
export type { FollowListType };

/*
 * 팔로우를 읽고 바꾸는 훅.
 * - 팔로우 여부는 한 곳에만 있지 않다. 프로필 정보, 팔로워·팔로잉 목록, 사용자 검색 결과가 저마다 받아 온 값을 갖는다.
 *   그래서 팔로우 요청이 끝나면 응답(반영 직후의 상태)으로 이 캐시들을 함께 맞춘다.
 * - 화면은 팔로우 요청을 직접 보내지 않고 useToggleFollow를 쓴다. 어느 화면에서 눌러도 같은 캐시가 바뀐다.
 */

type FollowListPage = CursorPageDto<UserWithFollowStatusDto>;

/** 한 사용자의 팔로워 목록 또는 팔로잉 목록(커서 기반 무한 스크롤) */
export const useFollowList = (profileUserId: string, type: FollowListType) =>
  useInfiniteQuery({
    queryKey: profileKeys.followList(profileUserId, type),
    queryFn: ({ pageParam }: { pageParam: string | undefined }): Promise<FollowListPage> => getFollowUsers(type, profileUserId, pageParam),
    ...cursorPageOptions,
  });

/** 로그인한 사용자의 id. 로그인 정보를 아직 받지 않았거나 비로그인이면 null */
const myIdOf = (queryClient: QueryClient) => queryClient.getQueryData<Pick<UserDto, 'id'> | null>(authKeys.me())?.id ?? null;

/**
 * 응답에 담긴 반영 직후의 상태로 팔로우를 보여 주는 캐시를 맞춘다. 상대 프로필(팔로우 여부, 팔로워 수), 내 프로필(팔로잉 수),
 * 팔로우 목록과 검색 결과의 팔로우 여부다. 바뀔 항목이 없는 캐시는 건드리지 않는다.
 */
const applyFollowState = (queryClient: QueryClient, state: FollowStateResDto) => {
  queryClient.setQueryData<Profile>(profileKeys.detail(state.userId), (profile) =>
    profile ? { ...profile, isFollowing: state.isFollowing, followerCount: state.followerCount } : undefined,
  );
  const myId = myIdOf(queryClient);
  if (myId) {
    queryClient.setQueryData<Profile>(profileKeys.detail(myId), (profile) =>
      profile ? { ...profile, followingCount: state.myFollowingCount } : undefined,
    );
  }
  const update = <TPage extends FollowListPage | UserSearchPage>(data: InfiniteData<TPage> | undefined) => {
    const isChanging = data?.pages.some((page) => page.items.some((user) => user.id === state.userId && user.isFollowing !== state.isFollowing));
    if (!data || !isChanging) return undefined;
    return {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        items: page.items.map((user) => (user.id === state.userId ? { ...user, isFollowing: state.isFollowing } : user)),
      })),
    };
  };
  queryClient.setQueriesData<InfiniteData<FollowListPage>>({ queryKey: profileKeys.followLists() }, update);
  queryClient.setQueriesData<InfiniteData<UserSearchPage>>({ queryKey: userKeys.searches() }, update);
};

/**
 * 팔로우 토글. 먼저 반영하지 않고, 응답을 기다리는 동안 버튼을 진행 중으로 보인 뒤 응답의 상태로 캐시를 맞춘다.
 * 서버는 이미 그 상태여도 거절하지 않고 지금 상태를 돌려주므로, 같은 요청이 겹쳐도 결과가 같다. 실패하면 바꾼 것이 없어 알리기만 한다.
 * 성공하면 "팔로우한 사람" 선반을 다시 받고, 팔로우 목록은 오래된 것으로만 표시한다(열려 있는 목록에서 방금 취소한 사람이
 * 사라지지 않게. 다음에 열 때 다시 받는다).
 * 진행 중인지는 사용자마다 기록해, 검색과 프로필에서 같은 사용자의 버튼이 함께 진행 중으로 보인다.
 */
export const useToggleFollow = (userId: string) => {
  const queryClient = useQueryClient();
  const isPending = useIsMutating({ mutationKey: userKeys.follow(userId) }) > 0;

  const { mutate } = useMutation({
    mutationKey: userKeys.follow(userId),
    mutationFn: (isFollowing: boolean) => (isFollowing ? addFollow(userId) : removeFollow(userId)),
    meta: { errorMessage: '팔로우 상태를 바꾸지 못했습니다.' },
    onSuccess: (state) => {
      applyFollowState(queryClient, state);
      void queryClient.invalidateQueries({ queryKey: profileKeys.followLists(), refetchType: 'none' });
      void invalidateTargets(queryClient, invalidationTargets.followChanged());
    },
  });

  /** 지금 화면에 보이는 팔로우 여부를 넘기면 그 반대로 바꾼다 */
  const toggleFollow = (isFollowing: boolean) => mutate(!isFollowing);

  return { toggleFollow, isPending };
};
