import { act, renderHook, waitFor } from '@testing-library/react';
import type { NotiResponseDto } from '@repo/dto';

import { useDeleteAllNotis, useNotiList, useReadAllNotis, useReadNoti, useUnreadNotiCount } from './noti';
import { notiKeys } from '@/services/cache/queryKeys';
import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';

jest.mock('@/services/api/internal/noti', () => ({
  getNotis: jest.fn(),
  markNotiRead: jest.fn(),
  markAllNotiRead: jest.fn(),
  deleteAllNotis: jest.fn(),
}));
jest.mock('@/services/api/internal/auth', () => ({ authMe: jest.fn(() => new Promise(() => undefined)) }));
jest.mock('react-toastify', () => ({ toast: { error: jest.fn() } }));

const { getNotis, markNotiRead, markAllNotiRead, deleteAllNotis } = jest.requireMock('@/services/api/internal/noti') as {
  getNotis: jest.Mock;
  markNotiRead: jest.Mock;
  markAllNotiRead: jest.Mock;
  deleteAllNotis: jest.Mock;
};
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

const noti = (id: string, isRead: boolean) => ({ id, isRead, createdAt: new Date().toISOString() }) as NotiResponseDto;

/** 로그인한 사용자의 알림 목록이 이미 캐시에 있는 상태에서, 목록과 함께 변경 훅을 띄운다 */
const renderWithList = <T>(useMutationHook: () => T, notis: NotiResponseDto[]) => {
  const queryClient = createTestQueryClient();
  seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true });
  queryClient.setQueryData(notiKeys.list(), notis);
  getNotis.mockResolvedValue(notis);
  const { result } = renderHook(() => ({ list: useNotiList(), count: useUnreadNotiCount(), mutation: useMutationHook() }), {
    wrapper: createQueryClientWrapper(queryClient),
  });
  return result;
};

describe('services/cache/noti — 알림 목록과 읽지 않은 수', () => {
  beforeEach(() => jest.clearAllMocks());

  it('로그인하지 않았으면 받지 않는다', () => {
    const queryClient = createTestQueryClient();
    seedAuthMe(queryClient, { userId: null, isAuthenticated: false });

    renderHook(() => useUnreadNotiCount(), { wrapper: createQueryClientWrapper(queryClient) });

    expect(getNotis).not.toHaveBeenCalled();
  });

  it('로그인 정보를 받는 중에도 받지 않는다', () => {
    renderHook(() => useNotiList(), { wrapper: createQueryClientWrapper(createTestQueryClient()) });

    expect(getNotis).not.toHaveBeenCalled();
  });

  it('로그인했으면 받고, 목록과 읽지 않은 수가 같은 요청 한 번을 나눠 쓴다', async () => {
    const queryClient = createTestQueryClient();
    seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true });
    getNotis.mockResolvedValue([noti('a', false), noti('b', true), noti('c', false)]);

    const { result } = renderHook(() => ({ list: useNotiList(), count: useUnreadNotiCount() }), {
      wrapper: createQueryClientWrapper(queryClient),
    });

    await waitFor(() => expect(result.current.count.data).toBe(2));
    expect(result.current.list.data).toHaveLength(3);
    expect(getNotis).toHaveBeenCalledTimes(1);
  });

  it('로그인했으면 5초마다 다시 받는다', async () => {
    jest.useFakeTimers();
    const queryClient = createTestQueryClient();
    seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true });
    getNotis.mockResolvedValue([]);

    renderHook(() => useUnreadNotiCount(), { wrapper: createQueryClientWrapper(queryClient) });
    await act(async () => {
      await Promise.resolve();
    });
    expect(getNotis).toHaveBeenCalledTimes(1);

    await act(async () => {
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
    });
    expect(getNotis).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });
});

describe('services/cache/noti — 읽음 처리와 삭제', () => {
  beforeEach(() => jest.clearAllMocks());

  it('알림 하나를 읽으면 그 알림만 먼저 읽음으로 바뀌고 읽지 않은 수가 준다', async () => {
    markNotiRead.mockResolvedValue(undefined);
    const result = renderWithList(useReadNoti, [noti('a', false), noti('b', false)]);

    act(() => result.current.mutation.mutate('a'));

    await waitFor(() => expect(result.current.count.data).toBe(1));
    expect(markNotiRead).toHaveBeenCalledWith('a');
    expect(result.current.list.data?.map((n) => n.isRead)).toEqual([true, false]);
  });

  it('읽음 처리가 실패하면 되돌리고 실패를 알린다', async () => {
    markNotiRead.mockRejectedValue(new Error('fail'));
    const result = renderWithList(useReadNoti, [noti('a', false)]);

    act(() => result.current.mutation.mutate('a'));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('요청 처리에 실패했습니다.'));
    expect(result.current.list.data?.[0]?.isRead).toBe(false);
    expect(result.current.count.data).toBe(1);
  });

  it('모두 읽으면 읽지 않은 수가 0이 되고, 실패하면 되돌린다', async () => {
    markAllNotiRead.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('fail'));
    const result = renderWithList(useReadAllNotis, [noti('a', false), noti('b', false)]);

    act(() => result.current.mutation.mutate());
    await waitFor(() => expect(result.current.count.data).toBe(0));

    const failed = renderWithList(useReadAllNotis, [noti('a', false)]);
    act(() => failed.current.mutation.mutate());
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(failed.current.count.data).toBe(1);
  });

  it('모두 지우면 목록이 비고, 실패하면 되돌린다', async () => {
    deleteAllNotis.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('fail'));
    const result = renderWithList(useDeleteAllNotis, [noti('a', false)]);

    act(() => result.current.mutation.mutate());
    await waitFor(() => expect(result.current.list.data).toEqual([]));

    const failed = renderWithList(useDeleteAllNotis, [noti('a', false)]);
    act(() => failed.current.mutation.mutate());
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(failed.current.list.data).toHaveLength(1);
  });
});
