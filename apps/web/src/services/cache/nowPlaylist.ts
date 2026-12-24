import { useMutation, useQuery } from '@tanstack/react-query';

import { getNowPlaylist, updateNowPlaylist } from '@/services/api/internal/nowPlaylist';
import { nowPlaylistKeys } from '@/services/cache/queryKeys';

/*
 * 로그인한 사용자의 저장된 재생 큐를 읽고 쓰는 훅.
 * 재생 큐의 원본은 플레이어 스토어(usePlayerStore)이고, 서버에는 나중에 저장해 두었다가 다음 접속 때 채운다.
 * 언제 받고 언제 저장할지는 hooks/player/useQueueSync.ts가 정한다.
 * 둘 다 사용자가 직접 한 요청이 아니라서 실패를 알리지 않는다. 대신 멈추지 않고 다시 시도한다.
 */

/** 받기가 실패하면 다시 시도하는 횟수. 간격은 TanStack Query 기본값(1초, 2초, 4초)을 따른다 */
const SAVED_QUEUE_RETRY_COUNT = 3;
/** 다시 시도해도 받지 못했을 때, 다시 받아 보는 간격 */
const SAVED_QUEUE_RELOAD_INTERVAL_MS = 30 * 1000;
/** 저장이 실패하면 다시 시도하는 횟수. 간격은 기본값(1초, 2초)을 따른다 */
const SAVE_QUEUE_RETRY_COUNT = 2;
/**
 * 저장 요청을 한 줄로 세우는 범위. 같은 범위의 저장은 앞 저장이 끝난 뒤에 나간다.
 * 동시에 보내면 늦게 끝난 옛 큐가 서버 값을 정할 수 있다(서버는 받은 큐로 통째로 바꾼다).
 */
const SAVE_QUEUE_SCOPE = { id: 'now-playlist:save' };

/**
 * 저장된 재생 큐. 받기 전에는 큐를 저장할 수 없으므로(저장된 큐를 지우게 된다) 받을 때까지 멈추지 않는다.
 * 다시 시도해도 실패하면 30초마다 다시 받아 본다.
 */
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
    refetchInterval: (query) => (query.state.status === 'error' ? SAVED_QUEUE_RELOAD_INTERVAL_MS : false),
  });

/** 재생 큐를 통째로 저장한다. onFailed는 다시 시도해도 실패한 저장마다 불린다 */
export const useSaveQueue = ({ onFailed }: { onFailed?: () => void } = {}) =>
  useMutation({
    mutationFn: updateNowPlaylist,
    meta: { silent: true },
    retry: SAVE_QUEUE_RETRY_COUNT,
    scope: SAVE_QUEUE_SCOPE,
    // mutate()에 넘기는 콜백은 마지막 요청에만 불리므로, 앞서 보낸 저장의 실패도 알 수 있게 여기에 둔다
    onError: () => onFailed?.(),
  });
