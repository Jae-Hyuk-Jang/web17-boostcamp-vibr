import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useQuery, type InfiniteData, type QueryClient } from '@tanstack/react-query';
import type { SearchUsersResDto } from '@repo/dto';

import UserSearchResults from './UserSearchResults';
import { userKeys } from '@/queryKeys';
import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

jest.mock('@/api/internal/follow', () => ({
  addFollow: jest.fn(),
  removeFollow: jest.fn(),
}));

const { addFollow, removeFollow } = jest.requireMock('@/api/internal/follow') as { addFollow: jest.Mock; removeFollow: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

type SearchUser = SearchUsersResDto['users'][number];
type SearchPages = InfiniteData<{ items: SearchUser[]; hasNext: boolean }>;

const SEARCH_KEY = userKeys.search('kim');

const searchUser = (id: string, isFollowing = false): SearchUser => ({ id, nickname: `닉네임-${id}`, profileImgUrl: null, isFollowing });

/** 검색 서랍처럼, 검색 결과 캐시의 사용자를 그대로 넘겨 그린다 */
function SearchResultsFromCache({ isAuthenticated = true }: { isAuthenticated?: boolean }) {
  const { data } = useQuery<SearchPages>({ queryKey: SEARCH_KEY, enabled: false });
  const users = data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <UserSearchResults
      users={users}
      hasNext={false}
      isLoadingMore={false}
      loadMoreRef={() => undefined}
      meId="me"
      isAuthenticated={isAuthenticated}
    />
  );
}

const renderResults = (users: SearchUser[], queryClient: QueryClient = createTestQueryClient(), isAuthenticated = true) => {
  seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true });
  queryClient.setQueryData<SearchPages>(SEARCH_KEY, { pages: [{ items: users, hasNext: false }], pageParams: [undefined] });
  return render(<SearchResultsFromCache isAuthenticated={isAuthenticated} />, { wrapper: createQueryClientWrapper(queryClient) });
};

describe('UserSearchResults — 검색 결과에서 팔로우하기(#228)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('팔로우를 누르면 응답 전에 버튼이 바뀌고, 항목이 다시 그려져도(스크롤) 그 값이 유지된다', async () => {
    addFollow.mockReturnValue(new Promise(() => undefined));
    const queryClient = createTestQueryClient();
    const { unmount } = renderResults([searchUser('user-a')], queryClient);

    fireEvent.click(screen.getByRole('button', { name: '팔로우' }));

    // 진행 중에는 버튼이 꺼지고 스피너를 보여 준다(aria-busy). 팔로우 여부는 검색 결과 캐시에 먼저 반영돼 이름이 '팔로우 중'이 된다
    await waitFor(() => expect(screen.getByRole('button', { name: '팔로우 중' })).toHaveAttribute('aria-busy', 'true'));
    expect(screen.getByRole('button', { name: '팔로우 중' })).toBeDisabled();
    expect(addFollow).toHaveBeenCalledWith('user-a');
    expect(queryClient.getQueryData<SearchPages>(SEARCH_KEY)?.pages[0]?.items[0]?.isFollowing).toBe(true);

    // 화면을 닫았다 다시 그려도 캐시의 값을 보여 준다(예전에는 검색 서랍이 따로 들고 있던 Map이 맡았다)
    unmount();
    render(<SearchResultsFromCache />, { wrapper: createQueryClientWrapper(queryClient) });
    expect(screen.getByRole('button', { name: '팔로우 중' })).toHaveAttribute('aria-busy', 'true');
    expect(queryClient.getQueryData<SearchPages>(SEARCH_KEY)?.pages[0]?.items[0]?.isFollowing).toBe(true);
  });

  it('요청이 끝나면 버튼이 "팔로우 중"으로 바뀌고, 다시 누르면 취소 요청을 보낸다', async () => {
    addFollow.mockResolvedValue(undefined);
    removeFollow.mockReturnValue(new Promise(() => undefined));
    renderResults([searchUser('user-a')]);

    fireEvent.click(screen.getByRole('button', { name: '팔로우' }));
    const followingButton = await screen.findByRole('button', { name: '팔로우 중' });

    fireEvent.click(followingButton);

    await waitFor(() => expect(removeFollow).toHaveBeenCalledWith('user-a'));
    expect(addFollow).toHaveBeenCalledTimes(1);
  });

  it('팔로우가 실패하면 버튼을 되돌리고 한 번 알린다(예전에는 아무 안내가 없었다)', async () => {
    addFollow.mockRejectedValue(new Error('fail'));
    renderResults([searchUser('user-a')]);

    fireEvent.click(screen.getByRole('button', { name: '팔로우' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('팔로우 상태를 바꾸지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: '팔로우' })).not.toBeDisabled();
  });

  it('같은 틱에 두 번 눌러도 요청을 한 번만 보낸다', async () => {
    addFollow.mockReturnValue(new Promise(() => undefined));
    renderResults([searchUser('user-a')]);

    const button = screen.getByRole('button', { name: '팔로우' });
    fireEvent.click(button);
    fireEvent.click(button);

    await waitFor(() => expect(addFollow).toHaveBeenCalledTimes(1));
    expect(removeFollow).not.toHaveBeenCalled();
  });

  it('로그인하지 않았으면 팔로우 버튼이 꺼져 있고, 나 자신에게는 ME를 보여 준다', () => {
    renderResults([searchUser('user-a'), searchUser('me')], createTestQueryClient(), false);

    expect(screen.getByRole('button', { name: '팔로우' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'ME' })).toBeDisabled();
  });
});
