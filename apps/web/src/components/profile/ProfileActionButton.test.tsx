import { render, screen, fireEvent, waitFor } from '@testing-library/react';

import ProfileActionButton from './ProfileActionButton';
import { createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

jest.mock('@/services/api/internal/follow', () => ({
  addFollow: jest.fn(),
  removeFollow: jest.fn(),
}));

const { addFollow, removeFollow } = jest.requireMock('@/services/api/internal/follow') as { addFollow: jest.Mock; removeFollow: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

const renderButton = (props: Partial<React.ComponentProps<typeof ProfileActionButton>> = {}) =>
  render(<ProfileActionButton loggedInUserId="me" profileUserId="other" isFollowing={false} renderIn="page" {...props} />, {
    wrapper: createQueryClientWrapper(),
  });

describe('ProfileActionButton — 특성화 테스트 (profile-info-caching #198)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('내 프로필이면(renderIn="page") Recap 버튼을 보여준다', () => {
    renderButton({ profileUserId: 'me' });

    expect(screen.getByTitle('프로필 리캡 생성')).toBeInTheDocument();
    expect(screen.queryByText('팔로우')).not.toBeInTheDocument();
  });

  it('내 프로필이면(renderIn="modal") 아무것도 렌더링하지 않는다', () => {
    const { container } = renderButton({ profileUserId: 'me', renderIn: 'modal' });

    expect(container).toBeEmptyDOMElement();
  });

  it('팔로우 중이 아니면 [팔로우] 버튼을 누르면 addFollow를 호출한다', async () => {
    addFollow.mockResolvedValue({ userId: 'other', isFollowing: true, followerCount: 1, myFollowingCount: 1 });

    renderButton({ isFollowing: false });

    fireEvent.click(screen.getByText('팔로우'));

    await waitFor(() => expect(addFollow).toHaveBeenCalledWith('other'));
    expect(removeFollow).not.toHaveBeenCalled();
  });

  it('팔로우 중이면 [팔로잉] 버튼을 누르면 removeFollow를 호출한다', async () => {
    removeFollow.mockResolvedValue({ userId: 'other', isFollowing: false, followerCount: 0, myFollowingCount: 0 });

    renderButton({ isFollowing: true });

    fireEvent.click(screen.getByText('팔로잉'));

    await waitFor(() => expect(removeFollow).toHaveBeenCalledWith('other'));
    expect(addFollow).not.toHaveBeenCalled();
  });

  it('요청 실패 시 에러 toast를 한 번 띄운다', async () => {
    addFollow.mockRejectedValue(new Error('fail'));

    renderButton({ isFollowing: false });

    fireEvent.click(screen.getByText('팔로우'));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('팔로우 상태를 바꾸지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  it('요청 처리 중에는 버튼이 disabled 상태(로딩 표시)가 된다', async () => {
    let resolveAddFollow: () => void = () => {};
    addFollow.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveAddFollow = resolve;
      }),
    );

    renderButton({ isFollowing: false });

    const button = screen.getByRole('button');
    fireEvent.click(button);

    await waitFor(() => expect(button).toBeDisabled());

    resolveAddFollow();
    await waitFor(() => expect(button).not.toBeDisabled());
  });

  it('로그인하지 않은 경우 버튼이 disabled 상태다', () => {
    renderButton({ loggedInUserId: null });

    expect(screen.getByRole('button')).toBeDisabled();
  });
});
