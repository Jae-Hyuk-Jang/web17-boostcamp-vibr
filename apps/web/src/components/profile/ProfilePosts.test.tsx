import { fireEvent, render, screen } from '@testing-library/react';
import type { PostPreviewDto } from '@repo/dto';

import ProfilePosts from './ProfilePosts';
import { MODAL_TYPES, useModalStore } from '@/stores';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockPush }) }));
const mockUseIsMobile = jest.fn();
jest.mock('@/hooks/useIsMobile', () => ({ __esModule: true, default: () => mockUseIsMobile() }));

const post: PostPreviewDto = {
  postId: 'post-1',
  coverImgUrl: 'https://example.com/cover.jpg',
  likeCount: 3,
  commentCount: 1,
  isMoreThanOneMusic: false,
};

describe('ProfilePosts — 프로필의 게시글 격자', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
  });

  it('게시글은 키보드로 갈 수 있는 버튼이고, 넓은 화면에서는 상세 모달을 연다', () => {
    mockUseIsMobile.mockReturnValue(false);
    render(<ProfilePosts posts={[post]} isMyProfile={false} userId="user-1" />);

    fireEvent.click(screen.getByRole('button', { name: '게시글 보기, 좋아요 3개, 댓글 1개' }));

    expect(useModalStore.getState().modalType).toBe(MODAL_TYPES.POST_DETAIL);
    expect(useModalStore.getState().modalProps).toEqual({ postId: 'post-1' });
  });

  it('좁은 화면에서는 게시글 목록 화면으로 간다', () => {
    mockUseIsMobile.mockReturnValue(true);
    render(<ProfilePosts posts={[post]} isMyProfile={false} userId="user-1" />);

    fireEvent.click(screen.getByRole('button', { name: /게시글 보기/ }));

    expect(mockPush).toHaveBeenCalledWith('/profile/user-1/posts?postId=post-1');
  });
});
