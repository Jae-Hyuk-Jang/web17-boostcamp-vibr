import { useMutation, useQuery } from '@tanstack/react-query';

import { getNowPlaylist, updateNowPlaylist } from '@/api/internal/nowPlaylist';
import { nowPlaylistKeys } from '@/queryKeys';

/*
 * 로그인한 사용자의 저장된 재생 큐를 읽고 쓰는 훅.
 * 재생 큐의 원본은 플레이어 스토어(usePlayerStore)이고, 서버에는 나중에 저장해 두었다가 다음 접속 때 채운다.
 * 언제 받고 언제 저장할지는 hooks/queue/useQueueSync.ts가 정한다.
 */

const SAVED_QUEUE_RETRY_COUNT = 2;
const SAVED_QUEUE_RETRY_DELAY_MS = 100;

/** 저장된 재생 큐 */
export const useSavedQueue = (enabled: boolean) =>
  useQuery({
    queryKey: nowPlaylistKeys.mine(),
    queryFn: getNowPlaylist,
    enabled,
    // 로그아웃 후 다른 사용자로 재로그인해도 항상 최신 서버 큐를 다시 불러오도록
    // 전역 기본 staleTime(60s)을 쓰지 않고 매번 stale 취급한다.
    staleTime: 0,
    refetchOnWindowFocus: false,
    retry: SAVED_QUEUE_RETRY_COUNT,
    retryDelay: SAVED_QUEUE_RETRY_DELAY_MS,
  });

/** 재생 큐를 통째로 저장한다 */
export const useSaveQueue = () =>
  useMutation({
    mutationFn: updateNowPlaylist,
    // 백그라운드 큐 동기화 실패는 사용자에게 토스트로 알리지 않는다(기존 동작 유지)
    meta: { silent: true },
    retry: SAVED_QUEUE_RETRY_COUNT,
    retryDelay: SAVED_QUEUE_RETRY_DELAY_MS,
  });
