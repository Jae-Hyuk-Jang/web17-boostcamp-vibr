import { act, renderHook, waitFor } from '@testing-library/react';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import type { GetUserDto as Profile, UserDto } from '@repo/dto';

import { useProfile, useUpdateProfile } from './profile';
import { authKeys, feedKeys, notiKeys, postKeys, profileKeys, userKeys } from '@/queryKeys';
import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

jest.mock('@/api/internal/user', () => ({
  getUser: jest.fn(),
  updateProfile: jest.fn(),
}));

jest.mock('@/api/internal/post', () => ({
  getUserProfilePosts: jest.fn(),
  getPostDetail: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const { getUser, updateProfile } = jest.requireMock('@/api/internal/user') as { getUser: jest.Mock; updateProfile: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

const mockProfile = (overrides: Partial<Profile> = {}): Profile => ({
  id: 'user-1',
  nickname: '닉네임',
  profileImgUrl: null,
  bio: '',
  followerCount: 0,
  followingCount: 0,
  isFollowing: false,
  ...overrides,
});

describe('useProfile — 공용 쿼리 훅 (profile-info-caching #199)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('마운트되면 getUser를 userId로 1회 호출해 결과를 반환한다', async () => {
    const profile = mockProfile();
    getUser.mockResolvedValue(profile);

    const { result } = renderHook(() => useProfile('user-1'), { wrapper: createQueryClientWrapper() });

    await waitFor(() => expect(result.current.data).toEqual(profile));
    expect(getUser).toHaveBeenCalledWith('user-1');
    expect(getUser).toHaveBeenCalledTimes(1);
  });

  it('실패 시 isError가 true가 된다', async () => {
    getUser.mockRejectedValue(new Error('network error'));

    const { result } = renderHook(() => useProfile('user-1'), { wrapper: createQueryClientWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('enabled: false면 fetch하지 않는다', () => {
    const { result } = renderHook(() => useProfile('user-1', false), { wrapper: createQueryClientWrapper() });

    expect(result.current.isPending).toBe(true);
    expect(getUser).not.toHaveBeenCalled();
  });

  it('staleTime(60초) 내에는 같은 userId를 다시 마운트해도 재요청하지 않는다 — 캐시 공유 계약', async () => {
    const queryClient = createTestQueryClient();
    const profile = mockProfile();
    getUser.mockResolvedValue(profile);

    const { result: first, unmount } = renderHook(() => useProfile('user-1'), { wrapper: createQueryClientWrapper(queryClient) });
    await waitFor(() => expect(first.current.data).toEqual(profile));
    unmount();

    const { result: second } = renderHook(() => useProfile('user-1'), { wrapper: createQueryClientWrapper(queryClient) });

    expect(second.current.data).toEqual(profile);
    expect(getUser).toHaveBeenCalledTimes(1);
  });

  it('profileKeys.detail는 userId별로 구분된 키를 만든다', () => {
    expect(profileKeys.detail('user-1')).toEqual(['profile', 'detail', 'user-1']);
    expect(profileKeys.detail('user-2')).toEqual(['profile', 'detail', 'user-2']);
  });

  it('서로 다른 userId를 연속 조회해도 캐시가 섞이지 않는다 — userId 격리 계약 (profile-info-caching #206, Success Criteria)', async () => {
    const queryClient = createTestQueryClient();
    const profileA = mockProfile({ id: 'user-a', nickname: 'A' });
    const profileB = mockProfile({ id: 'user-b', nickname: 'B' });
    getUser.mockImplementation((userId: string) => Promise.resolve(userId === 'user-a' ? profileA : profileB));

    const { result: resultA } = renderHook(() => useProfile('user-a'), { wrapper: createQueryClientWrapper(queryClient) });
    const { result: resultB } = renderHook(() => useProfile('user-b'), { wrapper: createQueryClientWrapper(queryClient) });

    await waitFor(() => expect(resultA.current.data).toEqual(profileA));
    await waitFor(() => expect(resultB.current.data).toEqual(profileB));

    // 두 캐시가 서로 값을 덮어쓰지 않았는지 재확인
    expect(queryClient.getQueryData(profileKeys.detail('user-a'))).toEqual(profileA);
    expect(queryClient.getQueryData(profileKeys.detail('user-b'))).toEqual(profileB);
  });
});

describe('프로필 수정 — 닉네임이 보이는 화면을 함께 갱신한다', () => {
  const ME = 'me';

  /** 내 닉네임이 보이는 화면의 캐시와, 건드리면 안 되는 캐시. 이름은 테스트 결과를 읽기 쉽게 하려는 것 */
  const RELATED_CACHES: Record<string, QueryKey> = {
    '내 프로필': profileKeys.detail(ME),
    '다른 사람 프로필': profileKeys.detail('other'),
    '게시글 상세': postKeys.detail('post-1'),
    댓글: postKeys.comments('post-1'),
    '피드 선반': feedKeys.shelves(),
    '프로필 게시물 피드': profileKeys.postsFeed(ME),
    '프로필 그리드': profileKeys.grid(ME),
    '팔로우 목록': profileKeys.followList('other', 'follower'),
    '사용자 검색': userKeys.search('닉네임'),
    알림: notiKeys.list(),
    '로그인 사용자': authKeys.me(),
  };

  const seedCaches = (queryClient: QueryClient) => {
    Object.values(RELATED_CACHES).forEach((queryKey) => queryClient.setQueryData(queryKey, { seeded: true }));
    seedAuthMe(queryClient, { userId: ME, isAuthenticated: true });
    queryClient.setQueryData(profileKeys.detail(ME), mockProfile({ id: ME, nickname: '옛 닉네임', bio: '옛 소개', followerCount: 3 }));
  };

  const invalidatedCaches = (queryClient: QueryClient) =>
    Object.entries(RELATED_CACHES)
      .filter(([, queryKey]) => queryClient.getQueryState(queryKey)?.isInvalidated)
      .map(([name]) => name);

  const setup = () => {
    const queryClient = createTestQueryClient();
    seedCaches(queryClient);
    const { result } = renderHook(() => useUpdateProfile(), { wrapper: createQueryClientWrapper(queryClient) });
    return { queryClient, result };
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('[경우 7] 닉네임을 고치면 내 프로필과 로그인 사용자 캐시에 반영하고, 닉네임이 보이는 게시글·댓글·피드·팔로우 목록·검색 결과를 갱신한다', async () => {
    // 서버는 수정된 프로필이 아니라 { success: true }만 돌려준다
    updateProfile.mockResolvedValue({ success: true });
    const { queryClient, result } = setup();

    act(() => result.current.mutate({ userId: ME, nickname: '새 닉네임', bio: '새 소개' }));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(updateProfile).toHaveBeenCalledWith({ nickname: '새 닉네임', bio: '새 소개' });
    // 저장을 요청한 값만 바꾸고 팔로워 수 같은 다른 값은 둔다
    expect(queryClient.getQueryData(profileKeys.detail(ME))).toMatchObject({ nickname: '새 닉네임', bio: '새 소개', followerCount: 3 });
    // 새로 다는 댓글의 작성자 표시가 이 닉네임을 쓴다
    expect(queryClient.getQueryData<UserDto>(authKeys.me())).toMatchObject({ id: ME, nickname: '새 닉네임' });
    // 로그인 사용자 캐시는 직접 고치므로 다시 받지 않는다. 프로필 그리드·남의 프로필·알림에는 내 닉네임이 없다
    expect(invalidatedCaches(queryClient)).toEqual([
      '내 프로필',
      '게시글 상세',
      '댓글',
      '피드 선반',
      '프로필 게시물 피드',
      '팔로우 목록',
      '사용자 검색',
    ]);
  });

  it('프로필 수정이 실패하면 캐시를 그대로 두고 한 번 알린다', async () => {
    updateProfile.mockRejectedValue(new Error('fail'));
    const { queryClient, result } = setup();

    act(() => result.current.mutate({ userId: ME, nickname: '새 닉네임', bio: '새 소개' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('프로필을 수정하지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(profileKeys.detail(ME))).toMatchObject({ nickname: '옛 닉네임', bio: '옛 소개' });
    expect(queryClient.getQueryData<UserDto>(authKeys.me())).toMatchObject({ nickname: 'me' });
    expect(invalidatedCaches(queryClient)).toEqual([]);
  });
});
