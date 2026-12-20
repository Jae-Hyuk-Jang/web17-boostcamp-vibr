import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { LikedUserDto } from '@repo/dto';

import LikedUsersModal from './LikedUsersModal';
import { MODAL_TYPES, useModalStore } from '@/stores';
import { postKeys } from '@/services/cache/queryKeys';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import { clickBackdrop } from '@/test-utils/layerTestUtils';
import { createLinkRouterWrapper } from '@/test-utils/LinkRouterWrapper';

const mockPush = jest.fn();

jest.mock('react-toastify', () => ({ toast: { error: jest.fn() } }));

jest.mock('@/services/api/internal/like', () => ({ getLikedUsers: jest.fn(), addLike: jest.fn(), removeLike: jest.fn() }));

const { getLikedUsers } = jest.requireMock('@/services/api/internal/like') as { getLikedUsers: jest.Mock };

const user = (id: string, nickname: string): LikedUserDto => ({ id, nickname, profileImgUrl: null });

const renderModal = (queryClient = createTestQueryClient()) => {
  useModalStore.getState().openModal(MODAL_TYPES.LIKED_USERS, { postId: 'post-1' });
  const QueryWrapper = createQueryClientWrapper(queryClient);
  const RouterWrapper = createLinkRouterWrapper(mockPush);
  return render(<LikedUsersModal />, {
    wrapper: ({ children }) => (
      <QueryWrapper>
        <RouterWrapper>{children}</RouterWrapper>
      </QueryWrapper>
    ),
  });
};

const isModalOpen = () => useModalStore.getState().isOpen;

describe('LikedUsersModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getLikedUsers.mockResolvedValue([]);
    useModalStore.getState().closeModal();
  });

  it('받는 동안에는 빈 상태 문구 대신 로딩을 보여 준다', () => {
    getLikedUsers.mockReturnValue(new Promise(() => undefined));
    renderModal();

    expect(getLikedUsers).toHaveBeenCalledWith('post-1');
    expect(screen.queryByText('좋아요한 사용자가 없습니다.')).not.toBeInTheDocument();
  });

  it('받지 못하면 오류 문구와 다시 시도 버튼을 보여 주고, 누르면 다시 받는다', async () => {
    getLikedUsers.mockRejectedValueOnce(new Error('fail'));
    renderModal();

    fireEvent.click(await screen.findByText('다시 시도'));

    expect(screen.getByText('좋아요 목록을 불러오지 못했습니다.')).toBeInTheDocument();
    await waitFor(() => expect(getLikedUsers).toHaveBeenCalledTimes(2));
  });

  it('다시 열 때 새로 받기가 실패해도, 전에 받은 목록을 오류 문구 대신 그대로 보여 준다', async () => {
    getLikedUsers.mockResolvedValueOnce([user('user-1', 'Alice')]).mockRejectedValueOnce(new Error('fail'));
    const queryClient = createTestQueryClient();
    const first = renderModal(queryClient);
    await screen.findByRole('link', { name: 'Alice' });
    first.unmount();

    renderModal(queryClient);

    await waitFor(() => expect(getLikedUsers).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(queryClient.getQueryState(postKeys.likedUsers('post-1'))?.status).toBe('error'));
    expect(screen.getByRole('link', { name: 'Alice' })).toBeInTheDocument();
    expect(screen.queryByText('좋아요 목록을 불러오지 못했습니다.')).not.toBeInTheDocument();
  });

  it('좋아요한 사람이 없으면 빈 상태 문구를 보여 준다', async () => {
    renderModal();

    expect(await screen.findByText('좋아요한 사용자가 없습니다.')).toBeInTheDocument();
  });

  it('사람은 그 사람의 프로필로 가는 링크이고, 누르면 닫고 이동한다', async () => {
    getLikedUsers.mockResolvedValue([user('user-1', 'Alice')]);
    renderModal();

    const link = await screen.findByRole('link', { name: 'Alice' });
    expect(link).toHaveAttribute('href', '/profile/user-1');
    fireEvent.click(link);

    expect(isModalOpen()).toBe(false);
    expect(mockPush).toHaveBeenCalledWith('/profile/user-1', expect.anything());
  });

  it('배경을 누르면 닫고, 패널 안을 누르면 닫지 않는다', () => {
    renderModal();

    fireEvent.click(screen.getByText('좋아요'));
    expect(isModalOpen()).toBe(true);

    clickBackdrop('좋아요');
    expect(isModalOpen()).toBe(false);
  });

  it('닫기 버튼을 누르면 닫는다', () => {
    renderModal();

    fireEvent.click(screen.getByRole('button', { name: '닫기' }));

    expect(isModalOpen()).toBe(false);
  });
});
