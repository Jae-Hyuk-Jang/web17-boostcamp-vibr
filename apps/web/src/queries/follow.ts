import { useInfiniteQuery, useIsMutating, useMutation, useQueryClient, type InfiniteData, type Query, type QueryClient } from '@tanstack/react-query';
import type { CursorPageDto, FollowStateResDto, GetUserDto as Profile, UserDto, UserWithFollowStatusDto } from '@repo/dto';

import { addFollow, getFollowUsers, removeFollow } from '@/api/internal/follow';
import { authKeys, invalidationTargets, profileKeys, userKeys, type FollowListType } from '@/queryKeys';
import { invalidateTargets } from '@/utils/invalidateTargets';
import { cursorPageOptions } from '@/utils/cursorPage';
import type { UserSearchPage } from './user';

/** 화면은 팔로우 목록의 종류를 여기서 가져온다(정의는 키를 만드는 queryKeys.ts에 있다) */
export type { FollowListType };

/*
 * 팔로우를 읽고 바꾸는 훅.
 * - 팔로우 여부는 한 곳에만 있지 않다. 프로필 정보, 팔로워·팔로잉 목록, 사용자 검색 결과가 저마다 받아 온 값을 갖는다.
 *   그래서 팔로우를 바꾸면 이 캐시들을 함께 먼저 고치고(낙관적 업데이트), 요청이 끝나면 응답(반영 직후의 상태)으로 프로필을 맞춘다.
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

type FollowVariables = { userId: string; isFollowing: boolean };

const hasData = (query: Query) => query.state.data !== undefined;

/** 로그인한 사용자의 id. 로그인 정보를 아직 받지 않았거나 비로그인이면 null */
const myIdOf = (queryClient: QueryClient) => queryClient.getQueryData<Pick<UserDto, 'id'> | null>(authKeys.me())?.id ?? null;

/**
 * 팔로우 여부를 보여 주는 캐시의 진행 중인 조회를 취소한다. 늦게 끝난 조회가 먼저 반영한 값을 옛 값으로 덮지 않게 하려는 것이다.
 * 아직 데이터가 없는(처음 받는 중인) 조회는 두는데, 취소하면 다시 받지 않아 로딩 상태로 멈추고 덮일 값도 없기 때문이다.
 */
const cancelFollowFetches = async (queryClient: QueryClient, userId: string) => {
  const myId = myIdOf(queryClient);
  await Promise.all([
    queryClient.cancelQueries({ queryKey: profileKeys.detail(userId), predicate: hasData }),
    myId ? queryClient.cancelQueries({ queryKey: profileKeys.detail(myId), predicate: hasData }) : undefined,
    queryClient.cancelQueries({ queryKey: profileKeys.followLists(), predicate: hasData }),
    queryClient.cancelQueries({ queryKey: userKeys.searches(), predicate: hasData }),
  ]);
};

/** 팔로우 목록과 검색 결과에서 이 사용자의 팔로우 여부를 바꾼다. 바뀔 항목이 없는 캐시는 건드리지 않는다 */
const setFollowFlagInUserLists = (queryClient: QueryClient, { userId, isFollowing }: FollowVariables) => {
  const update = <TPage extends FollowListPage | UserSearchPage>(data: InfiniteData<TPage> | undefined) => {
    const isChanging = data?.pages.some((page) => page.items.some((user) => user.id === userId && user.isFollowing !== isFollowing));
    if (!data || !isChanging) return undefined;
    return {
      ...data,
      pages: data.pages.map((page) => ({ ...page, items: page.items.map((user) => (user.id === userId ? { ...user, isFollowing } : user)) })),
    };
  };
  queryClient.setQueriesData<InfiniteData<FollowListPage>>({ queryKey: profileKeys.followLists() }, update);
  queryClient.setQueriesData<InfiniteData<UserSearchPage>>({ queryKey: userKeys.searches() }, update);
};

/** 내 프로필의 팔로잉 수를 delta만큼 바꾼다 */
const shiftMyFollowingCount = (queryClient: QueryClient, delta: number) => {
  const myId = myIdOf(queryClient);
  if (!myId) return;
  queryClient.setQueryData<Profile>(profileKeys.detail(myId), (profile) =>
    profile ? { ...profile, followingCount: Math.max(0, profile.followingCount + delta) } : undefined,
  );
};

/**
 * 서버가 준 반영 직후의 상태로 상대 프로필(팔로우 여부, 팔로워 수)과 내 팔로잉 수를 맞춘다(그 사이 다른 사람의 팔로우 포함).
 * 내 팔로잉 수는 다른 사용자에 대한 팔로우 요청이 남아 있으면 건너뛴다. 먼저 센 옛 수로, 진행 중인 요청이 먼저 반영해 둔 수를
 * 덮지 않게 하려는 것이다. 마지막 요청의 응답이 맞춘다.
 */
const applyFollowState = (queryClient: QueryClient, state: FollowStateResDto) => {
  queryClient.setQueryData<Profile>(profileKeys.detail(state.userId), (profile) =>
    profile ? { ...profile, isFollowing: state.isFollowing, followerCount: state.followerCount } : undefined,
  );
  if (queryClient.isMutating({ mutationKey: userKeys.follows() }) > 1) return;
  const myId = myIdOf(queryClient);
  if (!myId) return;
  queryClient.setQueryData<Profile>(profileKeys.detail(myId), (profile) =>
    profile ? { ...profile, followingCount: state.myFollowingCount } : undefined,
  );
};

/**
 * 팔로우 토글. 순서는 "먼저 반영 → 요청 → 서버 값으로 맞추기"다.
 * - 먼저 반영: 상대 프로필의 팔로우 여부와 팔로워 수, 내 프로필의 팔로잉 수, 팔로우 목록과 검색 결과의 팔로우 여부.
 * - 성공: 응답에 담긴 반영 직후의 상태로 프로필을 맞춘다(다시 받지 않는다).
 * - 실패: 먼저 반영한 값을 되돌리고 알린다. 서버의 상태를 모르므로 프로필과 검색 결과를 다시 받는다.
 * - 끝나면: "팔로우한 사람" 선반을 다시 받고, 팔로우 목록은 오래된 것으로만 표시한다. 다른 팔로우 요청이 아직 진행 중이면
 *   마지막 요청이 끝날 때 한 번만 한다. 먼저 끝난 쪽이 다시 받은 옛 값으로, 진행 중인 쪽이 먼저 반영해 둔 값을 덮지 않게 하려는 것이다.
 * 같은 사용자에 대한 팔로우 요청이 진행 중이면 어느 화면에서 눌러도 무시한다.
 */
export const useToggleFollow = (userId: string) => {
  const queryClient = useQueryClient();
  const isPending = useIsMutating({ mutationKey: userKeys.follow(userId) }) > 0;

  const { mutate } = useMutation({
    mutationKey: userKeys.follow(userId),
    mutationFn: (follow: FollowVariables) => (follow.isFollowing ? addFollow(follow.userId) : removeFollow(follow.userId)),
    meta: { errorMessage: '팔로우 상태를 바꾸지 못했습니다.' },
    onMutate: async (follow) => {
      await cancelFollowFetches(queryClient, follow.userId);

      const prevProfile = queryClient.getQueryData<Profile>(profileKeys.detail(follow.userId));
      queryClient.setQueryData<Profile>(profileKeys.detail(follow.userId), (profile) =>
        !profile || profile.isFollowing === follow.isFollowing
          ? undefined
          : { ...profile, isFollowing: follow.isFollowing, followerCount: Math.max(0, profile.followerCount + (follow.isFollowing ? 1 : -1)) },
      );
      shiftMyFollowingCount(queryClient, follow.isFollowing ? 1 : -1);
      setFollowFlagInUserLists(queryClient, follow);

      return { prevProfile };
    },
    onError: (_error, follow, context) => {
      const prevProfile = context?.prevProfile;
      if (prevProfile) {
        // 그 사이 바뀐 닉네임·소개는 두고 팔로우 여부와 팔로워 수만 되돌린다
        queryClient.setQueryData<Profile>(profileKeys.detail(follow.userId), (profile) =>
          profile ? { ...profile, isFollowing: prevProfile.isFollowing, followerCount: prevProfile.followerCount } : undefined,
        );
      }
      shiftMyFollowingCount(queryClient, follow.isFollowing ? -1 : 1);
      setFollowFlagInUserLists(queryClient, { userId: follow.userId, isFollowing: !follow.isFollowing });
    },
    onSuccess: (state) => applyFollowState(queryClient, state),
    onSettled: (_state, error) => {
      // 이 요청도 아직 진행 중으로 세어지므로, 1보다 크면 다른 팔로우 요청이 남아 있는 것이다
      if (queryClient.isMutating({ mutationKey: userKeys.follows() }) > 1) return;
      // 팔로우 목록은 오래된 것으로만 표시해, 열려 있는 목록은 그대로 두고 다음에 열 때 다시 받는다
      void queryClient.invalidateQueries({ queryKey: profileKeys.followLists(), refetchType: 'none' });
      // 화면은 이미 바뀌었으므로 기다리지 않는다(기다리면 다시 받는 동안 버튼이 잠긴다)
      void invalidateTargets(queryClient, error ? invalidationTargets.followFailed() : invalidationTargets.followChanged());
    },
  });

  /** 지금 화면에 보이는 팔로우 여부를 넘기면 그 반대로 바꾼다 */
  const toggleFollow = (isFollowing: boolean) => {
    if (queryClient.isMutating({ mutationKey: userKeys.follow(userId) }) > 0) return;
    mutate({ userId, isFollowing: !isFollowing });
  };

  return { toggleFollow, isPending };
};
