import { fireEvent, render, screen } from '@testing-library/react';
import NotiItem from './NotiItem';
import type { NotiView } from './noti.types';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockPush }) }));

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
  it('행, 이름, 읽음 버튼이 각각 키보드로 갈 수 있는 버튼이고 서로의 동작을 부르지 않는다', () => {
    const onClick = jest.fn();
    const onMarkRead = jest.fn();
    render(<NotiItem noti={noti} onClick={onClick} onMarkRead={onMarkRead} />);

    fireEvent.click(screen.getByRole('button', { name: '민지' }));
    expect(mockPush).toHaveBeenCalledWith('/profile/user-2');
    fireEvent.click(screen.getByRole('button', { name: '읽음' }));
    expect(onMarkRead).toHaveBeenCalledWith(noti);
    expect(onClick).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '민지 님이 댓글을 남겼습니다.' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
