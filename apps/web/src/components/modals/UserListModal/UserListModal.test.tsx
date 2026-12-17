import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useInView } from 'react-intersection-observer';
import type { InfiniteData } from '@tanstack/react-query';
import type { UserWithFollowStatusDto } from '@repo/dto';

import { UserListModal } from './UserListModal';
import { useModalStore, MODAL_TYPES } from '@/stores/useModalStore';
import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { profileKeys } from '@/queryKeys';
import type { FollowListType } from '@/queries/follow';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

jest.mock('react-intersection-observer', () => ({
  useInView: jest.fn(),
}));

const mockUseInView = useInView as jest.Mock;

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

jest.mock('@/api/internal/follow', () => ({
  addFollow: jest.fn(),
  removeFollow: jest.fn(),
  getFollowerUsers: jest.fn(),
  getFollowingUsers: jest.fn(),
}));

const followApi = jest.requireMock('@/api/internal/follow') as {
  addFollow: jest.Mock;
  removeFollow: jest.Mock;
  getFollowerUsers: jest.Mock;
  getFollowingUsers: jest.Mock;
};

const mockUser = (overrides: Partial<UserWithFollowStatusDto> = {}): UserWithFollowStatusDto => ({
  id: 'user-a',
  nickname: 'userA',
  profileImgUrl: null,
  isFollowing: false,
  ...overrides,
});

const listOf = (users: UserWithFollowStatusDto[]) => ({ users, hasNext: false, nextCursor: undefined });

const myProfile = { id: 'my-id', nickname: 'me', profileImgUrl: null, bio: '', followerCount: 0, followingCount: 5, isFollowing: false };

const renderModal = ({
  type = 'follower' as FollowListType,
  profileUserId = 'user-1',
  queryClient = createTestQueryClient(),
  loggedInUserId = 'me',
} = {}) => {
  // 실제로 여는 것과 같은 모달 종류로 연다(팔로잉 목록을 팔로워 모달 상태로 열지 않는다)
  useModalStore.getState().openModal(type === 'follower' ? MODAL_TYPES.FOLLOWER_USER : MODAL_TYPES.FOLLOWING_USER, { profileUserId });
  seedAuthMe(queryClient, { userId: loggedInUserId, isAuthenticated: true });
  return render(<UserListModal type={type} />, { wrapper: createQueryClientWrapper(queryClient) });
};

describe('UserListModal — 배경 클릭/닫기 버튼 특성화 테스트 (#66)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseInView.mockReturnValue({ ref: jest.fn(), inView: false });
    followApi.getFollowerUsers.mockResolvedValue(listOf([]));
  });

  it('배경을 클릭하면 모달이 닫힌다', () => {
    // #68: 별도 overlay div가 ModalShell로 흡수되어, backdrop이 곧 role="dialog" 요소다.
    renderModal();

    fireEvent.mouseDown(screen.getByRole('dialog'));

    expect(useModalStore.getState().isOpen).toBe(false);
  });

  it('닫기 버튼을 클릭하면 모달이 닫힌다', () => {
    renderModal();

    fireEvent.click(screen.getByRole('button'));

    expect(useModalStore.getState().isOpen).toBe(false);
  });
});

describe('UserListModal — 무한스크롤/팔로우 토글 특성화(#166)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseInView.mockReturnValue({ ref: jest.fn(), inView: false });
    followApi.getFollowerUsers.mockResolvedValue(listOf([]));
    followApi.getFollowingUsers.mockResolvedValue(listOf([]));
    // 응답 전에 반영되는지 보려고 응답을 붙잡아 둔다
    followApi.addFollow.mockReturnValue(new Promise(() => undefined));
  });

  it('팔로워 목록이면 제목과 함께 팔로워를 받아 와 렌더링한다', async () => {
    followApi.getFollowerUsers.mockResolvedValue(listOf([mockUser({ id: 'user-a' })]));

    renderModal({ type: 'follower', profileUserId: 'profile-owner' });

    await waitFor(() => expect(screen.getByText('userA')).toBeInTheDocument());
    expect(screen.getByText('팔로워 목록')).toBeInTheDocument();
    expect(followApi.getFollowerUsers).toHaveBeenCalledWith('profile-owner', undefined);
    expect(followApi.getFollowingUsers).not.toHaveBeenCalled();
  });

  it('팔로잉 목록이면 제목과 함께 팔로잉을 받아 온다', async () => {
    followApi.getFollowingUsers.mockResolvedValue(listOf([mockUser({ id: 'user-a', isFollowing: true })]));

    renderModal({ type: 'following', profileUserId: 'profile-owner' });

    await waitFor(() => expect(screen.getByText('userA')).toBeInTheDocument());
    expect(screen.getByText('팔로잉 목록')).toBeInTheDocument();
    expect(followApi.getFollowingUsers).toHaveBeenCalledWith('profile-owner', undefined);
    expect(followApi.getFollowerUsers).not.toHaveBeenCalled();
  });

  it('팔로우 버튼을 누르면 목록 항목의 팔로우 여부가 응답 전에 바뀌고, 그 값은 팔로우 목록 캐시에 있다', async () => {
    followApi.getFollowerUsers.mockResolvedValue(listOf([mockUser({ id: 'user-a', isFollowing: false })]));
    const queryClient = createTestQueryClient();

    renderModal({ queryClient });
    await waitFor(() => expect(screen.getByTitle('팔로우')).toBeInTheDocument());

    fireEvent.click(screen.getByTitle('팔로우'));

    await waitFor(() => expect(screen.getByTitle('팔로우 취소')).toBeInTheDocument());
    expect(followApi.addFollow).toHaveBeenCalledWith('user-a');
    const cached = queryClient.getQueryData<InfiniteData<{ items: UserWithFollowStatusDto[] }>>(profileKeys.followList('user-1', 'follower'));
    expect(cached?.pages[0]?.items[0]).toMatchObject({ id: 'user-a', isFollowing: true });
  });

  it('내 프로필에서 팔로우 토글 시 profile 캐시(팔로잉 수)가 증가한다 (profile-info-caching #204)', async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(profileKeys.detail('my-id'), myProfile);
    followApi.getFollowerUsers.mockResolvedValue(listOf([mockUser({ id: 'user-a', isFollowing: false })]));

    renderModal({ profileUserId: 'my-id', queryClient, loggedInUserId: 'my-id' });
    await waitFor(() => expect(screen.getByTitle('팔로우')).toBeInTheDocument());

    fireEvent.click(screen.getByTitle('팔로우'));

    await waitFor(() => expect(queryClient.getQueryData<{ followingCount: number }>(profileKeys.detail('my-id'))?.followingCount).toBe(6));
  });

  it('남의 프로필 목록에서 팔로우해도 내 팔로잉 수가 오른다(예전에는 내 목록에서 팔로우할 때만 올랐다)', async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(profileKeys.detail('my-id'), myProfile);
    followApi.getFollowerUsers.mockResolvedValue(listOf([mockUser({ id: 'user-a', isFollowing: false })]));

    renderModal({ profileUserId: 'someone-elses-profile', queryClient, loggedInUserId: 'my-id' });
    await waitFor(() => expect(screen.getByTitle('팔로우')).toBeInTheDocument());

    fireEvent.click(screen.getByTitle('팔로우'));

    await waitFor(() => expect(queryClient.getQueryData<{ followingCount: number }>(profileKeys.detail('my-id'))?.followingCount).toBe(6));
  });

  it('목록을 받지 못하면 "사용자가 없습니다" 대신 오류를 알리고, 다시 시도하면 목록을 보여 준다', async () => {
    followApi.getFollowerUsers.mockRejectedValue(new Error('fail'));
    renderModal();
    expect(await screen.findByText('목록을 불러오지 못했습니다.')).toBeInTheDocument();
    expect(screen.queryByText('사용자가 없습니다.')).not.toBeInTheDocument();

    followApi.getFollowerUsers.mockResolvedValue(listOf([mockUser({ id: 'user-a', isFollowing: false })]));
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));

    expect(await screen.findByTitle('팔로우')).toBeInTheDocument();
    expect(screen.queryByText('목록을 불러오지 못했습니다.')).not.toBeInTheDocument();
  });

  it('목록이 비어있으면 안내 문구를 표시한다', async () => {
    renderModal();

    await waitFor(() => expect(screen.getByText('사용자가 없습니다.')).toBeInTheDocument());
  });
});
