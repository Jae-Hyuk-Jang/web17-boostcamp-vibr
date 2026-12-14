'use client';

import { useCallback, useEffect, useRef } from 'react';
import { enqueueLog } from '@/utils/logQueue';
import { makePostDetailLog } from '@/api/internal/logging';

type Options = {
  postId: string;
  userId: string | null | undefined;
  isPlaying: boolean;
  currentMusicId: string | null | undefined;
  postMusicIds: string[];
};

type Result = {
  recordPlayedMusic: (musicId: string) => void;
};

/**
 * 게시글 상세 모달의 사용 기록(머문 시간, 재생한 곡 수, 곡별 재생 시간)을 모아 한 번 보낸다.
 * 한 게시글을 보는 동안을 한 번으로 센다. 시작할 때 초기화하고, 게시글이 바뀌거나 모달이 화면에서 사라질 때
 * (닫기 버튼, 배경, 뒤로가기, 다른 화면으로 이동 모두) 그 게시글의 기록을 보낸다.
 * 로그인한 사용자만 보낸다(서버 /api/logs가 AuthGuard).
 */
export default function usePostDetailUxLog({ postId, userId, isPlaying, currentMusicId, postMusicIds }: Options): Result {
  const playedMusicIdsRef = useRef<Set<string>>(new Set());
  const listenMsByMusicRef = useRef<Record<string, number>>({});
  const lastTickRef = useRef<number>(0);

  // 보낼 때는 그 순간의 로그인 정보를 쓴다(모달을 연 뒤에 로그인 정보가 도착해도 빠지지 않게)
  const userIdRef = useRef(userId);
  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  useEffect(() => {
    const openedAt = Date.now();
    const playedMusicIds = new Set<string>();
    const listenMsByMusic: Record<string, number> = {};
    playedMusicIdsRef.current = playedMusicIds;
    listenMsByMusicRef.current = listenMsByMusic;
    lastTickRef.current = openedAt;
    const latestUserId = userIdRef;

    return () => {
      if (!latestUserId.current) return;
      enqueueLog(makePostDetailLog({ postId, dwellMs: Date.now() - openedAt, playedMusicCount: playedMusicIds.size, listenMsByMusic }));
    };
  }, [postId]);

  const recordPlayedMusic = useCallback((musicId: string) => {
    if (musicId) playedMusicIdsRef.current.add(musicId);
  }, []);

  // 이 게시글의 곡을 재생한 시간을 1초마다 더한다
  useEffect(() => {
    const postMusicIdSet = new Set(postMusicIds);

    const tick = () => {
      const now = Date.now();
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;

      if (!userId || !isPlaying || !currentMusicId) return;
      if (!postMusicIdSet.has(currentMusicId)) return;

      const prev = listenMsByMusicRef.current[currentMusicId] ?? 0;
      listenMsByMusicRef.current[currentMusicId] = prev + Math.max(0, delta);
    };

    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [postMusicIds, userId, isPlaying, currentMusicId]);

  return { recordPlayedMusic };
}
