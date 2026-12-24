import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { NotiResponseDto } from '@repo/dto';

import { deleteAllNotis, getNotis, markAllNotiRead, markNotiRead } from '@/services/api/internal/noti';
import { useAuthMeQuery } from '@/services/cache/auth';
import { notiKeys } from '@/services/cache/queryKeys';

/*
 * 알림을 읽고 바꾸는 훅.
 * - 알림 목록은 5초마다 다시 받는다. 읽음 처리와 삭제는 목록 캐시에 먼저 반영하고(낙관적 업데이트),
 *   실패하면 누르기 전 목록으로 되돌린다. 서버 값과는 다음 폴링이 맞춘다.
 * - 알림은 다른 화면의 캐시에 들어 있지 않아, 변경 뒤에 따로 갱신할 캐시가 없다.
 */

const NOTI_POLLING_INTERVAL_MS = 5000;

/** 알림 목록 조회 설정. 로그인했을 때만 받고 폴링한다(로그인 정보를 받는 중에도 받지 않는다) */
const useNotiListOptions = () => {
  const { data: me } = useAuthMeQuery();
  const isLoggedIn = Boolean(me);
  return {
    queryKey: notiKeys.list(),
    queryFn: getNotis,
    enabled: isLoggedIn,
    refetchInterval: isLoggedIn ? NOTI_POLLING_INTERVAL_MS : false,
  } as const;
};

/** 내 알림 목록 */
export const useNotiList = () => useQuery(useNotiListOptions());

/**
 * 읽지 않은 알림 수. 헤더와 사이드바의 배지가 쓴다. 목록과 같은 캐시를 보되 수만 골라,
 * 폴링으로 목록이 바뀌어도 수가 같으면 배지를 다시 그리지 않는다. 늘 마운트돼 있어 폴링을 켜 두는 것도 이 둘이다.
 */
export const useUnreadNotiCount = () => useQuery({ ...useNotiListOptions(), select: (notis) => notis.filter((noti) => !noti.isRead).length });

/**
 * 알림 목록 캐시를 먼저 고치는 변경. 폴링이 늦게 끝나며 고친 값을 덮지 않게 진행 중인 조회를 먼저 취소하고,
 * 실패하면 누르기 전 목록으로 되돌린다.
 */
const useNotiListMutation = <TVariables = void>(
  mutationFn: (variables: TVariables) => Promise<void>,
  update: (notis: NotiResponseDto[], variables: TVariables) => NotiResponseDto[],
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onMutate: async (variables: TVariables) => {
      await queryClient.cancelQueries({ queryKey: notiKeys.list() });
      const prev = queryClient.getQueryData<NotiResponseDto[]>(notiKeys.list());
      queryClient.setQueryData<NotiResponseDto[]>(notiKeys.list(), (notis = []) => update(notis, variables));
      return { prev };
    },
    onError: (_error, _variables, context) => {
      if (context?.prev) queryClient.setQueryData(notiKeys.list(), context.prev);
    },
  });
};

/** 알림 하나를 읽음으로 바꾼다 */
export const useReadNoti = () =>
  useNotiListMutation(
    (notiId: string) => markNotiRead(notiId),
    (notis, notiId) => notis.map((noti) => (noti.id === notiId ? { ...noti, isRead: true } : noti)),
  );

/** 모든 알림을 읽음으로 바꾼다 */
export const useReadAllNotis = () =>
  useNotiListMutation(
    () => markAllNotiRead(),
    (notis) => notis.map((noti) => (noti.isRead ? noti : { ...noti, isRead: true })),
  );

/** 모든 알림을 지운다 */
export const useDeleteAllNotis = () =>
  useNotiListMutation(
    () => deleteAllNotis(),
    () => [],
  );
