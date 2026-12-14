'use client';

import { useEffect, useRef } from 'react';
import type { MusicResponseDto as Music } from '@repo/dto';

import { usePlayerStore } from '@/stores';
import useDebouncedValue from '@/hooks/useDebouncedValue';
import { useSaveQueue, useSavedQueue } from '@/queries/nowPlaylist';

type Options = { enabled: boolean };

const QUEUE_SYNC_DEBOUNCE_MS = 1500;

const idsOf = (queue: Music[]) => queue.map((music) => music.id).join(',');

/**
 * 로그인했을 때 플레이어의 재생 큐를 서버와 맞춘다. 요청은 queries/nowPlaylist.ts에 있다.
 * - 처음 한 번, 저장된 큐로 채운다. 받기 전에 넣은 곡은 저장된 큐 뒤에 붙인다.
 * - 저장된 큐를 받은 뒤로는 큐가 바뀔 때마다 변경을 잠시 모았다가 통째로 저장한다. 받기 전에는 저장하지 않는다.
 */
export const useQueueSync = ({ enabled }: Options) => {
  const queue = usePlayerStore((s) => s.queue);
  const initializeQueue = usePlayerStore((s) => s.initializeQueue);

  const hydratedRef = useRef(false);
  /**
   * 서버에 있다고 보는 큐의 곡 id. 받은 큐나 마지막으로 보낸 큐다. 같은 큐를 다시 보내지 않으려는 것이고,
   * 보낸 순간 바꾸는 이유는 앞 저장이 끝나기 전에 다음 변경이 와도 비교 대상이 서버에 곧 들어갈 값이어야 해서다.
   * 저장이 끝내 실패하면 서버에 무엇이 있는지 모르므로 비운다.
   */
  const syncedIdsRef = useRef<string | null>(null);

  const { data: savedQueue, isSuccess: isLoaded } = useSavedQueue(enabled);
  const { mutate: saveQueue } = useSaveQueue({
    onFailed: () => {
      syncedIdsRef.current = null;
    },
  });

  // enabled가 false면 서버와 완전 분리, 다시 true가 되면 처음 채우기부터 다시 한다
  useEffect(() => {
    if (!enabled) {
      hydratedRef.current = false;
      syncedIdsRef.current = null;
      return;
    }
    if (!isLoaded || hydratedRef.current) return;

    hydratedRef.current = true;
    const saved = savedQueue ?? [];
    syncedIdsRef.current = idsOf(saved);
    // 받기 전에 넣은 곡은 받기가 먼저 끝났다면 저장된 큐 뒤에 붙었을 것이므로 그렇게 합친다(같은 곡은 앞의 것을 남긴다).
    // 로그인과 로그아웃은 페이지를 새로 불러오므로, 받기 전의 큐에는 이번에 넣은 곡만 있다.
    initializeQueue([...saved, ...usePlayerStore.getState().queue]);
  }, [enabled, isLoaded, savedQueue, initializeQueue]);

  const debouncedQueue = useDebouncedValue(queue, QUEUE_SYNC_DEBOUNCE_MS);

  // 처음 채우기가 끝나기 전에 debouncedQueue 변화로 이 effect가 다시 돌지 않도록, mutate는 ref로만 참조한다
  const saveQueueRef = useRef(saveQueue);
  saveQueueRef.current = saveQueue;

  useEffect(() => {
    if (!enabled || !hydratedRef.current) return;

    const ids = idsOf(debouncedQueue);
    if (ids === syncedIdsRef.current) return;

    syncedIdsRef.current = ids;
    saveQueueRef.current(debouncedQueue);
  }, [enabled, debouncedQueue]);
};
