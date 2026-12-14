'use client';

import { useEffect, useRef } from 'react';
import { usePlayerStore } from '@/stores';
import useDebouncedValue from '@/hooks/useDebouncedValue';
import { useSaveQueue, useSavedQueue } from '@/queries/nowPlaylist';

type Options = { enabled: boolean };

const QUEUE_SYNC_DEBOUNCE_MS = 1500;

/**
 * 로그인했을 때 플레이어의 재생 큐를 서버와 맞춘다. 처음 한 번 저장된 큐로 채우고, 그 뒤로는 큐가 바뀔 때마다 저장한다.
 * 요청은 queries/nowPlaylist.ts에 있다.
 */
export const useQueueSync = ({ enabled }: Options) => {
  const queue = usePlayerStore((s) => s.queue);
  const initializeQueue = usePlayerStore((s) => s.initializeQueue);

  const hydratedRef = useRef(false);

  const { data: serverQueue, isSuccess: isInitialLoadSuccess } = useSavedQueue(enabled);

  // enabled가 false면 서버와 완전 분리, 다시 true가 되면 최초 로드부터 다시 수행
  useEffect(() => {
    if (!enabled) {
      hydratedRef.current = false;
      return;
    }
    if (!isInitialLoadSuccess || hydratedRef.current) return;

    hydratedRef.current = true;
    initializeQueue(serverQueue ?? []);
  }, [enabled, isInitialLoadSuccess, serverQueue, initializeQueue]);

  const debouncedQueue = useDebouncedValue(queue, QUEUE_SYNC_DEBOUNCE_MS);

  const { mutate: saveQueue } = useSaveQueue();

  // 최초 로드가 끝나기 전(hydratedRef 아직 false)에 debouncedQueue 변화로 이 effect가
  // 재실행되지 않도록, mutate 함수 자체는 ref로만 참조해 deps에서 제외한다.
  const saveQueueRef = useRef(saveQueue);
  saveQueueRef.current = saveQueue;

  useEffect(() => {
    if (!enabled || !hydratedRef.current) return;
    saveQueueRef.current(debouncedQueue);
  }, [enabled, debouncedQueue]);
};
