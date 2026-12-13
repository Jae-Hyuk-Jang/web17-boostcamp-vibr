import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { NotiResponseDto } from '@repo/dto';

import { deleteAllNotis, fetchNotis, markAllNotiRead, markNotiRead } from '@/api/internal/noti';
import { notiKeys } from '@/queryKeys';

/*
 * 알림을 읽고 바꾸는 훅.
 * - 알림 목록은 5초마다 다시 받는다. 읽음 처리와 삭제는 목록 캐시에 먼저 반영하고(낙관적 업데이트),
 *   실패하면 누르기 전 목록으로 되돌린다. 서버 값과는 다음 폴링이 맞춘다.
 * - 알림은 다른 화면의 캐시에 들어 있지 않아, 변경 뒤에 따로 갱신할 캐시가 없다.
 */

const NOTI_POLLING_INTERVAL_MS = 5000;

/** 내 알림 목록. enabled가 false면(비로그인) 받지 않고 폴링도 하지 않는다 */
export const useNotiList = (enabled: boolean) =>
  useQuery({
    queryKey: notiKeys.list(),
    queryFn: async () => (await fetchNotis()) as NotiResponseDto[],
    enabled,
    refetchInterval: enabled ? NOTI_POLLING_INTERVAL_MS : false,
  });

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
