'use client';

import type { NotiResponseDto } from '@repo/dto';

import { useAuthMe } from '@/hooks/useAuthMe';
import { useDeleteAllNotis, useNotiList, useReadAllNotis, useReadNoti } from '@/queries/noti';

type NotiFetchState = 'idle' | 'loading' | 'success' | 'error' | 'no-login';

type Result = {
  notis: NotiResponseDto[];
  unreadCount: number;
  status: NotiFetchState;
  readNoti: (notiId: string) => void;
  readAllNotis: () => void;
  deleteAllNotis: () => void;
};

/**
 * 알림 화면이 쓰는 상태. 로그인했을 때만 알림을 받고, 목록에서 읽지 않은 수와 화면 상태를 계산한다.
 * 알림을 읽고 바꾸는 요청은 queries/noti.ts에 있다.
 */
export default function useNotifications(): Result {
  // 로그인 정보를 받는 중에는 isAuthenticated가 false라 받지 않는다
  const { isAuthenticated: isEnabled } = useAuthMe();

  const { data: notis = [], isLoading: isNotisLoading, isError } = useNotiList(isEnabled);
  const { mutate: readNoti } = useReadNoti();
  const { mutate: readAllNotis } = useReadAllNotis();
  const { mutate: deleteAllNotis } = useDeleteAllNotis();

  const status: NotiFetchState = !isEnabled ? 'no-login' : isNotisLoading ? 'loading' : isError ? 'error' : 'success';
  const unreadCount = notis.filter((n) => !n.isRead).length;

  return {
    notis,
    unreadCount,
    status,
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
