import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';
import type { NotiResponseDto } from '@repo/dto';

import NotiDrawerContent from './NotiDrawerContent';
import { notiKeys } from '@/services/cache/queryKeys';
import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/services/api/internal/noti', () => ({
  getNotis: jest.fn(),
  markNotiRead: jest.fn(),
  markAllNotiRead: jest.fn().mockResolvedValue(undefined),
  deleteAllNotis: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@/services/api/internal/auth', () => ({ authMe: jest.fn(() => new Promise(() => undefined)) }));

const { getNotis } = jest.requireMock('@/services/api/internal/noti') as { getNotis: jest.Mock };

const noti = (id: string, isRead: boolean, createdAt: string) =>
  ({
    id,
    isRead,
    createdAt,
    type: 'FOLLOW',
    relatedType: 'user',
    relatedId: 'u',
    actor: { id: 'u', nickname: id, profileImgUrl: null },
  }) as unknown as NotiResponseDto;

const renderDrawer = (setup: (queryClient: QueryClient) => void) => {
  const queryClient = createTestQueryClient();
  setup(queryClient);
  render(<NotiDrawerContent />, { wrapper: createQueryClientWrapper(queryClient) });
  return queryClient;
};

describe('NotiDrawerContent — 알림 화면', () => {
  beforeEach(() => jest.clearAllMocks());

  it('로그인하지 않았으면 로그인 안내를 보여 주고 받지 않는다', () => {
    renderDrawer((queryClient) => seedAuthMe(queryClient, { userId: null, isAuthenticated: false }));

    expect(screen.getByText('로그인 후 확인해 주세요.')).toBeInTheDocument();
    expect(getNotis).not.toHaveBeenCalled();
  });

  it('받는 동안에는 불러오는 중, 처음 받기가 실패하면 실패 문구를 보여 준다', async () => {
    getNotis.mockRejectedValue(new Error('fail'));
    renderDrawer((queryClient) => seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true }));

    expect(screen.getByText('알림을 불러오는 중...')).toBeInTheDocument();
    expect(await screen.findByText('알림을 불러오지 못했습니다.')).toBeInTheDocument();
  });

  it('받은 목록이 있으면 다시 받기가 실패해도 목록을 그대로 보여 준다', async () => {
    getNotis.mockRejectedValue(new Error('fail'));
    const queryClient = renderDrawer((client) => {
      seedAuthMe(client, { userId: 'me', isAuthenticated: true });
      client.setQueryData(notiKeys.list(), [noti('첫알림', false, '2026-01-01T00:00:00.000Z')]);
    });

    await queryClient.refetchQueries({ queryKey: notiKeys.list() });

    await waitFor(() => expect(queryClient.getQueryState(notiKeys.list())?.status).toBe('error'));
    expect(screen.getByText('첫알림')).toBeInTheDocument();
    expect(screen.queryByText('알림을 불러오지 못했습니다.')).not.toBeInTheDocument();
  });

  it('서버가 준 순서(최신순)대로 그리고, 다시 정렬하지 않는다', async () => {
    getNotis.mockResolvedValue([noti('나중알림', false, '2026-01-01T00:00:00.000Z'), noti('먼저알림', false, '2026-02-01T00:00:00.000Z')]);
    renderDrawer((queryClient) => seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true }));

    await screen.findByText('나중알림');
    const text = document.body.textContent ?? '';
    expect(text.indexOf('나중알림')).toBeLessThan(text.indexOf('먼저알림'));
  });

  it('알림이 없으면 없다고 보여 주고, 모두 읽음·모두 삭제 버튼을 그리지 않는다', async () => {
    getNotis.mockResolvedValue([]);
    renderDrawer((queryClient) => seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true }));

    expect(await screen.findByText('알림이 없습니다.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '모두 읽음' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '모두 삭제' })).not.toBeInTheDocument();
  });

  it('모두 읽었으면 모두 읽음 버튼을 끈다', async () => {
    getNotis.mockResolvedValue([noti('읽은알림', true, '2026-01-01T00:00:00.000Z')]);
    renderDrawer((queryClient) => seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true }));

    expect(await screen.findByRole('button', { name: '모두 읽음' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: '모두 삭제' }));
    expect(screen.getByText('알림을 모두 삭제할까요?')).toBeInTheDocument();
  });
});
