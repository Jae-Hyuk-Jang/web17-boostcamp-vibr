import { fireEvent, render, screen } from '@testing-library/react';
import type { NotiResponseDto } from '@repo/dto';
import { NotiRelatedType, NotiThumbnailShapeType, NotiType } from '@repo/dto/values';
import NotiItem from './NotiItem';
import { createLinkRouterWrapper } from '@/test-utils/LinkRouterWrapper';

const noti: NotiResponseDto = {
  id: 'n1',
  actor: { id: 'user-2', nickname: '민지', profileImgUrl: null },
  type: NotiType.COMMENT,
  relatedId: 'post-1',
  relatedType: NotiRelatedType.POST,
  isRead: false,
  createdAt: new Date().toISOString(),
  thumbnailUrl: null,
  thumbnailShape: NotiThumbnailShapeType.CIRCLE,
};

describe('NotiItem — 알림 한 줄', () => {
  it('행, 이름, 읽음 버튼을 각각 키보드로 갈 수 있고 서로의 동작을 부르지 않는다', () => {
    const push = jest.fn();
    const onClick = jest.fn();
    const onMarkRead = jest.fn();
    const onNavigate = jest.fn();
    render(<NotiItem noti={noti} onClick={onClick} onMarkRead={onMarkRead} onNavigate={onNavigate} />, { wrapper: createLinkRouterWrapper(push) });

    // 이름은 프로필 링크이고, 앱 안에서 이동하면 드로어를 닫는다
    const name = screen.getByRole('link', { name: '민지' });
    expect(name).toHaveAttribute('href', '/profile/user-2');
    fireEvent.click(name);
    expect(push).toHaveBeenCalledWith('/profile/user-2', expect.anything());
    expect(onNavigate).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: '읽음' }));
    expect(onMarkRead).toHaveBeenCalledWith(noti);
    expect(onClick).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '민지 님이 회원님의 게시글에 댓글을 남겼습니다.' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('알림 종류로 문구를 만들고, 서버 시각을 지난 시간으로 보여 준다', () => {
    const like = { ...noti, type: NotiType.LIKE, createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString() };
    render(<NotiItem noti={like} onClick={jest.fn()} onMarkRead={jest.fn()} />, { wrapper: createLinkRouterWrapper(jest.fn()) });

    expect(screen.getByText('님이 회원님의 게시글에 좋아요를 눌렀습니다.')).toBeInTheDocument();
    expect(screen.getByText('5분 전')).toBeInTheDocument();
  });
});
