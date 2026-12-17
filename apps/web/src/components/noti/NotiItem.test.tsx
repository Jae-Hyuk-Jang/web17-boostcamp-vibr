import { fireEvent, render, screen } from '@testing-library/react';
import NotiItem from './NotiItem';
import type { NotiView } from './noti.types';
import { createLinkRouterWrapper } from '@/test-utils/LinkRouterWrapper';

const noti = {
  id: 'n1',
  actorUserId: 'user-2',
  actorNickname: '민지',
  messageBody: '님이 댓글을 남겼습니다.',
  isRead: false,
  thumbnailUrl: null,
  thumbnailShape: 'circle',
  createdAtText: '방금 전',
} as unknown as NotiView;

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

    fireEvent.click(screen.getByRole('button', { name: '민지 님이 댓글을 남겼습니다.' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
