import { act, renderHook, waitFor } from '@testing-library/react';
import type { SearchUserDto } from '@repo/dto';

import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import { useToggleFollow } from './follow';
import { useUserSearchQuery } from './user';

jest.mock('@/services/api/internal/user', () => ({ searchUsers: jest.fn() }));
jest.mock('@/services/api/internal/follow', () => ({
  addFollow: jest.fn(),
  removeFollow: jest.fn(),
  getFollowUsers: jest.fn(),
}));

const { searchUsers } = jest.requireMock('@/services/api/internal/user') as { searchUsers: jest.Mock };
const { addFollow } = jest.requireMock('@/services/api/internal/follow') as { addFollow: jest.Mock };

const user = (id: string, isFollowing = false): SearchUserDto => ({ id, nickname: id, profileImgUrl: null, isFollowing });

describe('useUserSearchQuery', () => {
  beforeEach(() => jest.clearAllMocks());

  it('검색어와 한 페이지 개수로 요청하고, 다음 페이지는 받은 커서로 요청한다', async () => {
    searchUsers.mockResolvedValueOnce({ items: [user('u1')], nextCursor: 'c1' });
    searchUsers.mockResolvedValueOnce({ items: [user('u2')] });
    const { result } = renderHook(() => useUserSearchQuery({ query: 'ab', enabled: true }), { wrapper: createQueryClientWrapper() });
    // 쿼리 결과는 읽은 속성이 바뀔 때만 다시 그려지므로, 뒤에서 확인할 data와 hasNextPage를 처음부터 읽는다
    const userIds = () => result.current.data?.pages.flatMap((p) => p.items.map((u) => u.id));

    await waitFor(() => expect(userIds()).toEqual(['u1']));
    expect(result.current.hasNextPage).toBe(true);
    expect(searchUsers).toHaveBeenLastCalledWith('ab', undefined, 10);

    await act(async () => {
      await result.current.fetchNextPage();
    });

    expect(searchUsers).toHaveBeenLastCalledWith('ab', 'c1', 10);
    await waitFor(() => expect(userIds()).toEqual(['u1', 'u2']));
    expect(result.current.hasNextPage).toBe(false);
  });

  it('꺼져 있으면 요청하지 않는다', async () => {
    renderHook(() => useUserSearchQuery({ query: 'ab', enabled: false }), { wrapper: createQueryClientWrapper() });

    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(searchUsers).not.toHaveBeenCalled();
  });

  it('검색 결과에서 팔로우하면 응답이 오고 결과의 팔로우 여부가 바뀐다(팔로우 훅이 이 캐시의 모양대로 고친다)', async () => {
    searchUsers.mockResolvedValue({ items: [user('target'), user('other')] });
    addFollow.mockResolvedValue({ userId: 'target', isFollowing: true, followerCount: 1, myFollowingCount: 1 });
    const wrapper = createQueryClientWrapper(createTestQueryClient());
    const search = renderHook(() => useUserSearchQuery({ query: 'ab', enabled: true }), { wrapper });
    const follow = renderHook(() => useToggleFollow('target'), { wrapper });
    await waitFor(() => expect(search.result.current.isSuccess).toBe(true));

    act(() => follow.result.current.toggleFollow(false));

    await waitFor(() =>
      expect(search.result.current.data?.pages[0]?.items).toEqual([
        { ...user('target'), isFollowing: true },
        { ...user('other'), isFollowing: false },
      ]),
    );
  });
});
