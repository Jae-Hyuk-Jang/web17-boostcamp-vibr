import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { LikedUserDto } from '@repo/dto';

import { LikedUsersModal } from './LikedUsersModal';
import { MODAL_TYPES, useModalStore } from '@/stores';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import { clickBackdrop } from '@/test-utils/layerTestUtils';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('react-toastify', () => ({ toast: { error: jest.fn() } }));

jest.mock('@/api/internal/like', () => ({ getLikedUsers: jest.fn(), addLike: jest.fn(), removeLike: jest.fn() }));

const { getLikedUsers } = jest.requireMock('@/api/internal/like') as { getLikedUsers: jest.Mock };

const user = (id: string, nickname: string): LikedUserDto => ({ id, nickname, profileImgUrl: null });

const renderModal = () => {
  useModalStore.getState().openModal(MODAL_TYPES.LIKED_USERS, { postId: 'post-1' });
  return render(<LikedUsersModal />, { wrapper: createQueryClientWrapper(createTestQueryClient()) });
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

  it('좋아요한 사람이 없으면 빈 상태 문구를 보여 준다', async () => {
    renderModal();

    expect(await screen.findByText('좋아요한 사용자가 없습니다.')).toBeInTheDocument();
  });

  it('사람을 누르면 닫고 그 사람의 프로필로 간다', async () => {
    getLikedUsers.mockResolvedValue([user('user-1', 'Alice')]);
    renderModal();

    fireEvent.click(await screen.findByRole('button', { name: 'Alice' }));

    expect(isModalOpen()).toBe(false);
    expect(mockPush).toHaveBeenCalledWith('/profile/user-1');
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
