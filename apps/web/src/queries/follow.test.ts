import { act, renderHook, waitFor } from '@testing-library/react';
import type { InfiniteData, QueryClient, QueryKey } from '@tanstack/react-query';
import type { FollowStateResDto, GetUserDto as Profile, UserWithFollowStatusDto } from '@repo/dto';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { feedKeys, profileKeys, userKeys } from '@/queryKeys';
import { useFollowList, useToggleFollow } from './follow';

jest.mock('react-intersection-observer', () => ({
  useInView: () => ({ ref: jest.fn(), inView: false }),
}));

jest.mock('@/api/internal/follow', () => ({
  addFollow: jest.fn(),
  removeFollow: jest.fn(),
  getFollowUsers: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const followApi = jest.requireMock('@/api/internal/follow') as {
  addFollow: jest.Mock;
  removeFollow: jest.Mock;
  getFollowUsers: jest.Mock;
};
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

const ME = 'me';
const TARGET = 'user-a';
const OTHER = 'user-b';

type UserPage = { items: UserWithFollowStatusDto[]; nextCursor?: string };

const profileOf = (id: string, overrides: Partial<Profile> = {}): Profile => ({
  id,
  nickname: id,
  profileImgUrl: null,
  bio: '',
  followerCount: 3,
  followingCount: 5,
  isFollowing: false,
  ...overrides,
});

/** 서버가 팔로우·취소를 반영한 직후에 돌려주는 상태 */
const followState = (userId: string, isFollowing: boolean, followerCount: number, myFollowingCount: number): FollowStateResDto => ({
  userId,
  isFollowing,
  followerCount,
  myFollowingCount,
});

const listUser = (id: string, isFollowing = false): UserWithFollowStatusDto => ({ id, nickname: id, profileImgUrl: null, isFollowing });

const pagesOf = (users: UserWithFollowStatusDto[]): InfiniteData<UserPage> => ({
  pages: [{ items: users }],
  pageParams: [undefined],
});

const SEARCH_KEY = userKeys.search('user');
const MY_FOLLOWING_KEY = profileKeys.followList(ME, 'following');
const TARGET_FOLLOWER_KEY = profileKeys.followList(TARGET, 'follower');

/** 팔로우 여부나 수가 보이는 화면의 캐시와, 건드리면 안 되는 캐시. 이름은 테스트 결과를 읽기 쉽게 하려는 것 */
const RELATED_CACHES: Record<string, QueryKey> = {
  '상대 프로필': profileKeys.detail(TARGET),
  '내 프로필': profileKeys.detail(ME),
  '내 팔로잉 목록': MY_FOLLOWING_KEY,
  '상대 팔로워 목록': TARGET_FOLLOWER_KEY,
  '사용자 검색': SEARCH_KEY,
  '피드 선반': feedKeys.shelves(),
  '프로필 게시물 목록': profileKeys.posts(TARGET),
};

/** 아직 팔로우하지 않은 TARGET과 OTHER가 검색 결과와 목록에 보이는 상태 */
const seedCaches = (queryClient: QueryClient) => {
  seedAuthMe(queryClient, { userId: ME, isAuthenticated: true });
  queryClient.setQueryData(profileKeys.detail(TARGET), profileOf(TARGET));
  queryClient.setQueryData(profileKeys.detail(ME), profileOf(ME));
  queryClient.setQueryData(MY_FOLLOWING_KEY, pagesOf([listUser(TARGET), listUser(OTHER)]));
  queryClient.setQueryData(TARGET_FOLLOWER_KEY, pagesOf([listUser(OTHER)]));
  queryClient.setQueryData(SEARCH_KEY, pagesOf([listUser(TARGET), listUser(OTHER)]));
  queryClient.setQueryData(feedKeys.shelves(), { seeded: true });
  queryClient.setQueryData(profileKeys.posts(TARGET), { seeded: true });
};

const invalidatedCaches = (queryClient: QueryClient) =>
  Object.entries(RELATED_CACHES)
    .filter(([, queryKey]) => queryClient.getQueryState(queryKey)?.isInvalidated)
    .map(([name]) => name);

const profileIn = (queryClient: QueryClient, userId: string) => queryClient.getQueryData<Profile>(profileKeys.detail(userId));

/** 목록 캐시에서 그 사용자의 팔로우 여부. 목록에 없으면 undefined */
const flagIn = (queryClient: QueryClient, queryKey: QueryKey, userId: string) =>
  queryClient
    .getQueryData<InfiniteData<UserPage>>(queryKey)
    ?.pages.flatMap((page) => page.items)
    .find((user) => user.id === userId)?.isFollowing;

const setup = () => {
  const queryClient = createTestQueryClient();
  seedCaches(queryClient);
  const wrapper = createQueryClientWrapper(queryClient);
  return { queryClient, wrapper };
};

/** 응답을 붙잡아 두는 요청. settle()로 성공시키거나 fail()로 실패시킨다 */
const heldRequest = <T = void>() => {
  let settle: (value: T) => void = () => undefined;
  let fail: (error: Error) => void = () => undefined;
  const promise = new Promise<T>((resolve, reject) => {
    settle = resolve;
    fail = reject;
  });
  return { promise, settle: (value: T) => settle(value), fail: (error: Error) => fail(error) };
};

describe('팔로우 — 팔로우 여부가 보이는 캐시에 먼저 반영하고, 요청이 끝나면 응답의 상태로 맞춘다', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('[경우 6] 검색 결과에서 팔로우하면 응답 전에 검색 결과·프로필·팔로우 목록에 반영하고, 끝나면 응답의 수로 맞추고 "팔로우한 사람" 선반만 다시 받게 한다', async () => {
    const request = heldRequest<FollowStateResDto>();
    followApi.addFollow.mockReturnValue(request.promise);
    const { queryClient, wrapper } = setup();
    const { result } = renderHook(() => useToggleFollow(TARGET), { wrapper });

    act(() => result.current.toggleFollow(false));

    // 응답 전: 팔로우 여부가 보이는 모든 곳과 숫자가 먼저 바뀐다
    await waitFor(() => expect(flagIn(queryClient, SEARCH_KEY, TARGET)).toBe(true));
    expect(flagIn(queryClient, MY_FOLLOWING_KEY, TARGET)).toBe(true);
    expect(profileIn(queryClient, TARGET)).toMatchObject({ isFollowing: true, followerCount: 4 });
    expect(profileIn(queryClient, ME)).toMatchObject({ followingCount: 6 });
    // 다른 사용자의 팔로우 여부는 그대로다
    expect(flagIn(queryClient, SEARCH_KEY, OTHER)).toBe(false);
    expect(followApi.addFollow).toHaveBeenCalledWith(TARGET);
    expect(invalidatedCaches(queryClient)).toEqual([]);

    // 서버가 센 수에는 그 사이 다른 사람의 팔로우도 들어 있다
    await act(async () => request.settle(followState(TARGET, true, 10, 7)));

    await waitFor(() => expect(profileIn(queryClient, TARGET)).toMatchObject({ isFollowing: true, followerCount: 10 }));
    expect(profileIn(queryClient, ME)).toMatchObject({ followingCount: 7 });
    // 프로필은 응답으로 맞췄으니 다시 받지 않는다. 팔로우 목록은 다음에 열 때 받고, 선반은 다시 받는다
    expect(invalidatedCaches(queryClient)).toEqual(['내 팔로잉 목록', '상대 팔로워 목록', '피드 선반']);
    expect(flagIn(queryClient, SEARCH_KEY, TARGET)).toBe(true);
    expect(toast.error).not.toHaveBeenCalled();
    expect(followApi.removeFollow).not.toHaveBeenCalled();
  });

  it('팔로우 중인 사용자를 누르면 취소 요청을 보내고 숫자를 줄인다', async () => {
    followApi.removeFollow.mockReturnValue(new Promise(() => undefined));
    const { queryClient, wrapper } = setup();
    queryClient.setQueryData(profileKeys.detail(TARGET), profileOf(TARGET, { isFollowing: true }));
    queryClient.setQueryData(SEARCH_KEY, pagesOf([listUser(TARGET, true)]));
    const { result } = renderHook(() => useToggleFollow(TARGET), { wrapper });

    act(() => result.current.toggleFollow(true));

    await waitFor(() => expect(followApi.removeFollow).toHaveBeenCalledWith(TARGET));
    expect(followApi.addFollow).not.toHaveBeenCalled();
    expect(flagIn(queryClient, SEARCH_KEY, TARGET)).toBe(false);
    expect(profileIn(queryClient, TARGET)).toMatchObject({ isFollowing: false, followerCount: 2 });
    expect(profileIn(queryClient, ME)).toMatchObject({ followingCount: 4 });
  });

  it('팔로우가 실패하면 먼저 반영한 값을 되돌리고 한 번 알리며, 서버 값을 다시 받게 한다', async () => {
    const request = heldRequest();
    followApi.addFollow.mockReturnValue(request.promise);
    const { queryClient, wrapper } = setup();
    const { result } = renderHook(() => useToggleFollow(TARGET), { wrapper });

    act(() => result.current.toggleFollow(false));
    await waitFor(() => expect(flagIn(queryClient, SEARCH_KEY, TARGET)).toBe(true));
    // 응답을 기다리는 동안 상대가 닉네임을 바꾼 프로필을 다시 받았다
    queryClient.setQueryData<Profile>(profileKeys.detail(TARGET), (prev) => (prev ? { ...prev, nickname: '새 닉네임' } : prev));

    await act(async () => request.fail(new Error('fail')));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('팔로우 상태를 바꾸지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(flagIn(queryClient, SEARCH_KEY, TARGET)).toBe(false);
    expect(flagIn(queryClient, MY_FOLLOWING_KEY, TARGET)).toBe(false);
    // 팔로우 여부와 팔로워 수만 되돌리고 그 사이 바뀐 닉네임은 둔다
    expect(profileIn(queryClient, TARGET)).toMatchObject({ isFollowing: false, followerCount: 3, nickname: '새 닉네임' });
    expect(profileIn(queryClient, ME)).toMatchObject({ followingCount: 5 });
    // 실패해도 화면이 서버와 어긋나 있을 수 있으므로(이미 팔로우한 사용자 등) 다시 받게 한다
    expect(invalidatedCaches(queryClient)).toContain('상대 프로필');
    expect(invalidatedCaches(queryClient)).toContain('사용자 검색');
  });

  it('같은 사용자에 대한 팔로우 요청이 진행 중이면 다른 화면(검색·프로필)에서 눌러도 무시하고, 두 화면 모두 진행 중으로 보인다', async () => {
    const request = heldRequest();
    followApi.addFollow.mockReturnValue(request.promise);
    const { wrapper } = setup();
    const search = renderHook(() => useToggleFollow(TARGET), { wrapper });
    const profile = renderHook(() => useToggleFollow(TARGET), { wrapper });

    act(() => {
      search.result.current.toggleFollow(false);
      profile.result.current.toggleFollow(false); // 같은 틱, 다른 화면
    });

    await waitFor(() => expect(profile.result.current.isPending).toBe(true));
    expect(search.result.current.isPending).toBe(true);
    await waitFor(() => expect(followApi.addFollow).toHaveBeenCalledTimes(1));
    expect(followApi.removeFollow).not.toHaveBeenCalled();

    await act(async () => request.settle());
    await waitFor(() => expect(search.result.current.isPending).toBe(false));
    expect(profile.result.current.isPending).toBe(false);
  });

  it('두 사용자를 연달아 팔로우하면 먼저 끝난 요청은 내 팔로잉 수를 덮지 않고, 마지막 요청이 끝날 때 맞추고 선반을 한 번 다시 받게 한다', async () => {
    const first = heldRequest<FollowStateResDto>();
    const second = heldRequest<FollowStateResDto>();
    followApi.addFollow.mockImplementation((userId: string) => (userId === TARGET ? first.promise : second.promise));
    const { queryClient, wrapper } = setup();
    const target = renderHook(() => useToggleFollow(TARGET), { wrapper });
    const other = renderHook(() => useToggleFollow(OTHER), { wrapper });

    act(() => {
      target.result.current.toggleFollow(false);
      other.result.current.toggleFollow(false);
    });
    await waitFor(() => expect(followApi.addFollow).toHaveBeenCalledTimes(2));
    expect(profileIn(queryClient, ME)).toMatchObject({ followingCount: 7 });

    // 첫 응답의 팔로잉 수(6)는 서버에 아직 닿지 않은 두 번째 팔로우를 세지 않았다
    await act(async () => first.settle(followState(TARGET, true, 4, 6)));
    await waitFor(() => expect(target.result.current.isPending).toBe(false));
    expect(profileIn(queryClient, TARGET)).toMatchObject({ followerCount: 4 });
    expect(profileIn(queryClient, ME)).toMatchObject({ followingCount: 7 });
    expect(invalidatedCaches(queryClient)).toEqual([]);
    expect(flagIn(queryClient, SEARCH_KEY, OTHER)).toBe(true);

    await act(async () => second.settle(followState(OTHER, true, 1, 7)));
    await waitFor(() => expect(invalidatedCaches(queryClient)).toContain('피드 선반'));
    expect(profileIn(queryClient, ME)).toMatchObject({ followingCount: 7 });
  });

  it('한 사용자의 팔로우가 실패해도, 그 사이 다른 사용자에게 먼저 반영한 값은 되돌리지 않는다', async () => {
    const first = heldRequest();
    followApi.addFollow.mockImplementation((userId: string) => (userId === TARGET ? first.promise : new Promise(() => undefined)));
    const { queryClient, wrapper } = setup();
    const target = renderHook(() => useToggleFollow(TARGET), { wrapper });
    const other = renderHook(() => useToggleFollow(OTHER), { wrapper });

    act(() => {
      target.result.current.toggleFollow(false);
      other.result.current.toggleFollow(false);
    });
    await waitFor(() => expect(followApi.addFollow).toHaveBeenCalledTimes(2));

    await act(async () => first.fail(new Error('fail')));
    await waitFor(() => expect(target.result.current.isPending).toBe(false));

    expect(flagIn(queryClient, SEARCH_KEY, TARGET)).toBe(false);
    expect(flagIn(queryClient, SEARCH_KEY, OTHER)).toBe(true);
    expect(flagIn(queryClient, TARGET_FOLLOWER_KEY, OTHER)).toBe(true);
    // 내 팔로잉 수: 5 + 1(TARGET) + 1(OTHER) - 1(TARGET 실패)
    expect(profileIn(queryClient, ME)).toMatchObject({ followingCount: 6 });
  });

  it('누르기 전에 시작된 검색 결과 조회가 옛 값을 들고 늦게 끝나도, 먼저 반영한 팔로우 여부를 덮지 않는다', async () => {
    followApi.addFollow.mockReturnValue(new Promise(() => undefined));
    const staleSearch = heldRequest<InfiniteData<UserPage>>();
    const { queryClient, wrapper } = setup();
    const { result } = renderHook(() => useToggleFollow(TARGET), { wrapper });
    // 창 포커스 때 다시 받기처럼, 팔로우하기 전의 값을 읽어 가는 조회
    void queryClient.fetchQuery({ queryKey: SEARCH_KEY, queryFn: () => staleSearch.promise, staleTime: 0 }).catch(() => undefined);
    await waitFor(() => expect(queryClient.getQueryState(SEARCH_KEY)?.fetchStatus).toBe('fetching'));

    act(() => result.current.toggleFollow(false));
    await waitFor(() => expect(flagIn(queryClient, SEARCH_KEY, TARGET)).toBe(true));
    await act(async () => staleSearch.settle(pagesOf([listUser(TARGET, false), listUser(OTHER, false)])));

    expect(flagIn(queryClient, SEARCH_KEY, TARGET)).toBe(true);
  });

  it('처음 받는 중인(아직 데이터가 없는) 프로필 조회는 취소하지 않는다(취소하면 다시 받지 않아 로딩에서 멈춘다)', async () => {
    followApi.addFollow.mockReturnValue(new Promise(() => undefined));
    const firstLoad = heldRequest<Profile>();
    const { queryClient, wrapper } = setup();
    queryClient.removeQueries({ queryKey: profileKeys.detail(TARGET) });
    const { result } = renderHook(() => useToggleFollow(TARGET), { wrapper });
    void queryClient.fetchQuery({ queryKey: profileKeys.detail(TARGET), queryFn: () => firstLoad.promise }).catch(() => undefined);

    act(() => result.current.toggleFollow(false));
    await waitFor(() => expect(followApi.addFollow).toHaveBeenCalledTimes(1));

    expect(queryClient.getQueryState(profileKeys.detail(TARGET))?.fetchStatus).toBe('fetching');
    await act(async () => firstLoad.settle(profileOf(TARGET, { isFollowing: true, followerCount: 4 })));
    await waitFor(() => expect(profileIn(queryClient, TARGET)).toMatchObject({ isFollowing: true, followerCount: 4 }));
  });

  it('로그인 정보가 없으면 내 팔로잉 수는 건드리지 않는다', async () => {
    followApi.addFollow.mockReturnValue(new Promise(() => undefined));
    const { queryClient, wrapper } = setup();
    seedAuthMe(queryClient, { userId: null, isAuthenticated: false });
    const { result } = renderHook(() => useToggleFollow(TARGET), { wrapper });

    act(() => result.current.toggleFollow(false));

    await waitFor(() => expect(flagIn(queryClient, SEARCH_KEY, TARGET)).toBe(true));
    expect(profileIn(queryClient, ME)).toMatchObject({ followingCount: 5 });
  });
});

describe('팔로우 목록 읽기', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('종류에 따라 팔로워 목록 또는 팔로잉 목록을 받아 오고, 둘을 따로 캐시한다', async () => {
    followApi.getFollowUsers.mockImplementation(async (type: string) =>
      type === 'follower' ? { items: [listUser('follower-1')] } : { items: [listUser('following-1', true)] },
    );
    const { queryClient, wrapper } = setup();

    const follower = renderHook(() => useFollowList('profile-owner', 'follower'), { wrapper });
    const following = renderHook(() => useFollowList('profile-owner', 'following'), { wrapper });

    await waitFor(() => expect(follower.result.current.data?.pages[0]?.items).toEqual([listUser('follower-1')]));
    await waitFor(() => expect(following.result.current.data?.pages[0]?.items).toEqual([listUser('following-1', true)]));
    expect(followApi.getFollowUsers).toHaveBeenCalledWith('follower', 'profile-owner', undefined);
    expect(followApi.getFollowUsers).toHaveBeenCalledWith('following', 'profile-owner', undefined);
    expect(flagIn(queryClient, profileKeys.followList('profile-owner', 'follower'), 'follower-1')).toBe(false);
    expect(flagIn(queryClient, profileKeys.followList('profile-owner', 'following'), 'following-1')).toBe(true);
  });

  it('열려 있는 내 팔로잉 목록에서 팔로우를 취소하면 그 사람을 목록에 남겨 두고(다시 누를 수 있게), 다음에 열 때 다시 받게 한다', async () => {
    followApi.getFollowUsers.mockResolvedValue({ items: [listUser(TARGET, true)] });
    followApi.removeFollow.mockResolvedValue(followState(TARGET, false, 2, 4));
    const queryClient = createTestQueryClient();
    seedAuthMe(queryClient, { userId: ME, isAuthenticated: true });
    const wrapper = createQueryClientWrapper(queryClient);
    const list = renderHook(() => useFollowList(ME, 'following'), { wrapper });
    await waitFor(() => expect(list.result.current.data?.pages[0]?.items).toEqual([listUser(TARGET, true)]));
    const { result } = renderHook(() => useToggleFollow(TARGET), { wrapper });

    // 서버 목록에서는 이제 빠진다
    followApi.getFollowUsers.mockResolvedValue({ items: [] });
    act(() => result.current.toggleFollow(true));

    await waitFor(() => expect(queryClient.getQueryState(MY_FOLLOWING_KEY)?.isInvalidated).toBe(true));
    await act(async () => undefined);
    expect(list.result.current.data?.pages[0]?.items).toEqual([listUser(TARGET, false)]);
    expect(followApi.getFollowUsers).toHaveBeenCalledTimes(1);
  });
});
