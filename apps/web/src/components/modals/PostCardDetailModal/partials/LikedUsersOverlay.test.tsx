import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { LikedUserDto } from '@repo/dto';

import LikedUsersOverlay from './LikedUsersOverlay';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('react-toastify', () => ({ toast: { error: jest.fn() } }));

jest.mock('@/api/internal/like', () => ({ getLikedUsers: jest.fn(), addLike: jest.fn(), removeLike: jest.fn() }));

const { getLikedUsers } = jest.requireMock('@/api/internal/like') as { getLikedUsers: jest.Mock };

const user = (id: string, nickname: string): LikedUserDto => ({ id, nickname, profileImgUrl: null });

const renderOverlay = () => {
  const onClose = jest.fn();
  const view = render(<LikedUsersOverlay postId="post-1" onClose={onClose} />, { wrapper: createQueryClientWrapper(createTestQueryClient()) });
  return { ...view, onClose };
};

describe('LikedUsersOverlay', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getLikedUsers.mockResolvedValue([]);
  });

  it('받는 동안에는 빈 상태 문구 대신 로딩을 보여 준다', () => {
    getLikedUsers.mockReturnValue(new Promise(() => undefined));
    renderOverlay();

    expect(getLikedUsers).toHaveBeenCalledWith('post-1');
    expect(screen.queryByText('좋아요한 사용자가 없습니다.')).not.toBeInTheDocument();
  });

  it('받지 못하면 오류 문구와 다시 시도 버튼을 보여 주고, 누르면 다시 받는다', async () => {
    getLikedUsers.mockRejectedValueOnce(new Error('fail'));
    renderOverlay();

    fireEvent.click(await screen.findByText('다시 시도'));

    expect(screen.getByText('좋아요 목록을 불러오지 못했습니다.')).toBeInTheDocument();
    await waitFor(() => expect(getLikedUsers).toHaveBeenCalledTimes(2));
  });

  it('좋아요한 사람이 없으면 빈 상태 문구를 보여 준다', async () => {
    renderOverlay();

    expect(await screen.findByText('좋아요한 사용자가 없습니다.')).toBeInTheDocument();
  });

  it('사람을 누르면 닫고 그 사람의 프로필로 간다', async () => {
    getLikedUsers.mockResolvedValue([user('user-1', 'Alice')]);
    const { onClose } = renderOverlay();

    fireEvent.click(await screen.findByRole('button', { name: 'Alice' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/profile/user-1');
  });

  it('배경을 누르면 닫고, 패널 안을 누르면 닫지 않는다', () => {
    const { container, onClose } = renderOverlay();

    fireEvent.mouseDown(screen.getByText('좋아요'));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(container.firstElementChild as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('닫기 버튼을 누르면 닫는다', () => {
    const { onClose } = renderOverlay();

    fireEvent.click(screen.getByRole('button', { name: '닫기' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
