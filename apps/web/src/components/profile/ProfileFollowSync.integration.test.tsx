import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useInView } from 'react-intersection-observer';
import type { UserWithFollowStatusDto } from '@repo/dto';

import ProfileView from './ProfileView';
import { UserListModal } from '@/components/modals/UserListModal/UserListModal';
import { useModalStore, MODAL_TYPES } from '@/stores';
import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

jest.mock('react-intersection-observer', () => ({
  useInView: jest.fn(),
}));

const mockUseInView = useInView as jest.Mock;

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));

jest.mock('@/api/internal/post', () => ({
  getUserProfilePosts: jest.fn(),
}));

jest.mock('@/api/internal/follow', () => ({
  addFollow: jest.fn(),
  removeFollow: jest.fn(),
  getFollowerUsers: jest.fn(),
  getFollowingUsers: jest.fn(),
}));

jest.mock('@/api/internal/user', () => ({
  getUser: jest.fn(),
}));

const { getUserProfilePosts } = jest.requireMock('@/api/internal/post') as { getUserProfilePosts: jest.Mock };
const { addFollow, getFollowingUsers } = jest.requireMock('@/api/internal/follow') as { addFollow: jest.Mock; getFollowingUsers: jest.Mock };
const { getUser } = jest.requireMock('@/api/internal/user') as { getUser: jest.Mock };

const myProfile = {
  id: 'my-id',
  nickname: '나',
  profileImgUrl: null,
  bio: '',
  followerCount: 0,
  followingCount: 5,
  isFollowing: false,
};

const mockListUser = (overrides: Partial<UserWithFollowStatusDto> = {}): UserWithFollowStatusDto => ({
  id: 'other-user',
  nickname: '다른유저',
  profileImgUrl: null,
  isFollowing: false,
  ...overrides,
});

describe('프로필 쓰기 전파 통합 테스트 — UserListModal ↔ ProfileView (profile-info-caching #206, Success Criteria)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseInView.mockReturnValue({ ref: jest.fn(), inView: false });
    useModalStore.setState({ isOpen: true, modalType: MODAL_TYPES.FOLLOWING_USER, modalProps: { profileUserId: 'my-id' } });
    getUser.mockResolvedValue(myProfile);
    getUserProfilePosts.mockResolvedValue({ items: [], hasNext: false, nextCursor: undefined });
    getFollowingUsers.mockResolvedValue({ users: [mockListUser({ isFollowing: false })], hasNext: false, nextCursor: undefined });
  });

  it('UserListModal에서 내 프로필을 대상으로 팔로우하면, 같은 화면의 ProfileView 팔로잉 수가 즉시 갱신되고 요청이 끝나면 서버 값으로 맞춰진다', async () => {
    const queryClient = createTestQueryClient();
    seedAuthMe(queryClient, { userId: 'my-id', isAuthenticated: true });
    // 응답 전에 반영되는지 보려고 응답을 붙잡아 둔다
    let resolveAddFollow: () => void = () => undefined;
    addFollow.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveAddFollow = resolve;
      }),
    );

    render(
      <>
        <ProfileView userId="my-id" />
        <UserListModal type="following" />
      </>,
      { wrapper: createQueryClientWrapper(queryClient) },
    );

    await waitFor(() => expect(screen.getByText('5')).toBeInTheDocument());

    fireEvent.click(screen.getByTitle('팔로우'));

    await waitFor(() => expect(addFollow).toHaveBeenCalledWith('other-user'));
    await waitFor(() => expect(screen.getByText('6')).toBeInTheDocument());
    expect(screen.queryByText('5')).not.toBeInTheDocument();

    // 요청이 끝나면 프로필을 서버에서 다시 받아 맞춘다. 서버의 팔로잉 수는 다른 기기에서 한 팔로우까지 더해 7이다
    getUser.mockResolvedValue({ ...myProfile, followingCount: 7 });
    await act(async () => resolveAddFollow());

    await waitFor(() => expect(screen.getByText('7')).toBeInTheDocument());
    expect(getUser).toHaveBeenCalledTimes(2);
  });
});
