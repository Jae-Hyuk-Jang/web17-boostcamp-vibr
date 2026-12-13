'use client';

import type { NotiResponseDto } from '@repo/dto';

import { useAuthMe } from '@/hooks/auth/client';
import { useDeleteAllNotis, useNotiList, useReadAllNotis, useReadNoti } from '@/queries/noti';

type NotiFetchState = 'idle' | 'loading' | 'success' | 'error' | 'no-login';

type Result = {
  notis: NotiResponseDto[];
  unreadCount: number;
  status: NotiFetchState;
  errorMessage: string | null;
  readNoti: (notiId: string) => void;
  readAllNotis: () => void;
  deleteAllNotis: () => void;
};

/**
 * 알림 화면이 쓰는 상태. 로그인했을 때만 알림을 받고, 목록에서 읽지 않은 수와 화면 상태를 계산한다.
 * 알림을 읽고 바꾸는 요청은 queries/noti.ts에 있다.
 */
export default function useNotifications(): Result {
  const { isAuthenticated, isLoading } = useAuthMe();
  const isEnabled = isAuthenticated && !isLoading;

  const { data: notis = [], isLoading: isNotisLoading, isError, error } = useNotiList(isEnabled);
  const { mutate: readNoti } = useReadNoti();
  const { mutate: readAllNotis } = useReadAllNotis();
  const { mutate: deleteAllNotis } = useDeleteAllNotis();

  const status: NotiFetchState = !isEnabled ? 'no-login' : isNotisLoading ? 'loading' : isError ? 'error' : 'success';
  const errorMessage = isError ? ((error as Error)?.message ?? '알림을 불러오지 못했습니다.') : null;
  const unreadCount = notis.filter((n) => !n.isRead).length;

  return {
    notis,
    unreadCount,
    status,
    errorMessage,
    readNoti: (notiId: string) => {
      readNoti(notiId);
    },
    readAllNotis: () => {
      if (notis.length === 0 || notis.every((n) => n.isRead)) return;
      readAllNotis();
    },
    deleteAllNotis: () => {
      if (notis.length === 0) return;
      deleteAllNotis();
    },
  };
}
