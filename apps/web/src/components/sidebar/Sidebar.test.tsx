import { fireEvent, render, screen } from '@testing-library/react';

import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { clickBackdrop } from '@/test-utils/layerTestUtils';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import Sidebar from './Sidebar';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }), usePathname: () => '/' }));
jest.mock('@/services/api/internal/noti', () => ({
  getNotis: jest.fn().mockResolvedValue([
    {
      id: 'n1',
      type: 'FOLLOW',
      isRead: false,
      createdAt: '2026-01-01T00:00:00.000Z',
      actor: { id: 'user-2', nickname: '민지', profileImgUrl: null },
    },
  ]),
}));

const CONFIRM_TITLE = '알림을 모두 삭제할까요?';

const renderSidebar = () => {
  const queryClient = createTestQueryClient();
  seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true });
  render(<Sidebar />, { wrapper: createQueryClientWrapper(queryClient) });
};
const openNotifications = () => fireEvent.click(screen.getByTitle('알림'));
const drawer = () => screen.getByRole('heading', { name: '알림' }).closest('[inert]');
const isDrawerOpen = () => drawer() === null;
const confirm = () => screen.queryByRole('dialog', { name: CONFIRM_TITLE });

describe('Sidebar — 알림 드로어', () => {
  it('닫혀 있으면 내용을 그리지 않고 포커스도 받지 않는다. 한 번 열면 닫아도 내용을 남긴다', async () => {
    renderSidebar();
    expect(isDrawerOpen()).toBe(false);
    expect(screen.queryByText('알림을 불러오는 중...')).not.toBeInTheDocument();

    openNotifications();
    expect(isDrawerOpen()).toBe(true);
    expect(await screen.findByText('모두 삭제')).toBeInTheDocument();

    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(isDrawerOpen()).toBe(false);
    expect(screen.getByText('모두 삭제')).toBeInTheDocument();
  });

  it('드로어에서 연 확인창이 떠 있으면 Escape와 배경 클릭은 확인창만 닫는다', async () => {
    renderSidebar();
    openNotifications();
    const openConfirm = () => fireEvent.click(screen.getByText('모두 삭제'));
    await screen.findByText('모두 삭제');

    openConfirm();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(confirm()).not.toBeInTheDocument();
    expect(isDrawerOpen()).toBe(true);

    openConfirm();
    fireEvent.mouseDown(confirm()!.parentElement!);
    clickBackdrop(CONFIRM_TITLE);
    expect(confirm()).not.toBeInTheDocument();
    expect(isDrawerOpen()).toBe(true);
  });
});
