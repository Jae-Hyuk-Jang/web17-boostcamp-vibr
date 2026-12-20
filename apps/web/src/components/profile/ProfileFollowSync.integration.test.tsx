import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useInView } from 'react-intersection-observer';
import type { FollowStateResDto, UserWithFollowStatusDto } from '@repo/dto';

import ProfileView from './ProfileView';
import UserListModal from '@/modals/UserListModal';
import { useModalStore, MODAL_TYPES } from '@/stores';
import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

jest.mock('react-intersection-observer', () => ({
  useInView: jest.fn(),
}));

const mockUseInView = useInView as jest.Mock;

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));

jest.mock('@/services/api/internal/post', () => ({
  getUserProfilePosts: jest.fn(),
}));

jest.mock('@/services/api/internal/follow', () => ({
  addFollow: jest.fn(),
  removeFollow: jest.fn(),
  getFollowUsers: jest.fn(),
}));

jest.mock('@/services/api/internal/user', () => ({
  getUser: jest.fn(),
}));

const { getUserProfilePosts } = jest.requireMock('@/services/api/internal/post') as { getUserProfilePosts: jest.Mock };
const { addFollow, getFollowUsers } = jest.requireMock('@/services/api/internal/follow') as { addFollow: jest.Mock; getFollowUsers: jest.Mock };
const { getUser } = jest.requireMock('@/services/api/internal/user') as { getUser: jest.Mock };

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
    getUserProfilePosts.mockResolvedValue({ items: [] });
    getFollowUsers.mockResolvedValue({ items: [mockListUser({ isFollowing: false })] });
  });

  it('UserListModal에서 내 프로필을 대상으로 팔로우하면, 응답이 온 뒤 같은 화면의 ProfileView 팔로잉 수가 응답 값으로 바뀌고 프로필을 다시 받지 않는다', async () => {
    const queryClient = createTestQueryClient();
    seedAuthMe(queryClient, { userId: 'my-id', isAuthenticated: true });
    let resolveAddFollow: (state: FollowStateResDto) => void = () => undefined;
    addFollow.mockReturnValue(
      new Promise<FollowStateResDto>((resolve) => {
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

    // 응답 전에는 그대로다(먼저 반영하지 않는다)
    await waitFor(() => expect(addFollow).toHaveBeenCalledWith('other-user'));
    expect(screen.getByText('5')).toBeInTheDocument();

    // 서버의 팔로잉 수는 다른 기기에서 한 팔로우까지 더해 7이다
    await act(async () => resolveAddFollow({ userId: 'other-user', isFollowing: true, followerCount: 1, myFollowingCount: 7 }));

    await waitFor(() => expect(screen.getByText('7')).toBeInTheDocument());
    expect(getUser).toHaveBeenCalledTimes(1);
  });
});
