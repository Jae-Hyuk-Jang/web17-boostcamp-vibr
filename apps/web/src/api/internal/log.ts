import axios from 'axios';
import type { LogEventDto } from '@repo/dto';

import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { readStorage } from '@/utils/storage';

/**
 * 화면에서 일어난 일(게시글 상세에 머문 시간, 보관함·글쓰기에 담은 곡)을 모아 /api/logs로 보낸다.
 * 화면은 enqueueLog만 부르고, 보내기는 모아서 나중에 한다. 실패해도 사용자에게 알리지 않는다.
 */

/** /api/logs는 로그인한 사용자만 받으므로(AuthGuard), 토큰이 없으면 보내지 않는다 */
const logsClient = axios.create({
  baseURL: '/api',
  timeout: 5000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

const MISSING_TOKEN = 'Missing appJwt for /api/logs';

logsClient.interceptors.request.use((config) => {
  const token = readStorage('session', APP_ACCESS_TOKEN_STORAGE_KEY);
  if (!token) return Promise.reject(new Error(MISSING_TOKEN));

  config.headers = config.headers ?? {};
  config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** 이만큼 모이면 바로 보낸다 */
const FLUSH_SIZE = 20;
/** 덜 모여도 이만큼 지나면 보낸다 */
const FLUSH_INTERVAL_MS = 3000;
/** 못 보낸 채 쌓이면 오래된 것부터 버린다 */
const MAX_BUFFER_SIZE = 200;
/** 이보다 큰 이벤트는 버린다(대략의 바이트) */
const MAX_EVENT_BYTES = 8_000;
/** 한 번에 보내는 최대 개수 */
const MAX_BATCH_SIZE = 50;

let buffer: LogEventDto[] = [];
let flushTimer: number | null = null;
let isFlushing = false;

/** 실패하면 1초부터 두 배씩(최대 16초) 기다렸다 다시 보낸다 */
let backoffMs = 0;
let backoffUntil = 0;

const scheduleFlush = (delayMs = FLUSH_INTERVAL_MS) => {
  if (flushTimer) return;

  flushTimer = window.setTimeout(() => {
    flushTimer = null;
    void flushLogs();
  }, delayMs);
};

const dropOldestIfOverflow = () => {
  const overflow = buffer.length - MAX_BUFFER_SIZE;
  if (overflow > 0) buffer = buffer.slice(overflow);
};

const approxBytes = (obj: unknown): number => {
  try {
    return new Blob([JSON.stringify(obj)]).size;
  } catch {
    return Number.MAX_SAFE_INTEGER;
  }
};

const canFlushNow = () => backoffUntil <= 0 || Date.now() >= backoffUntil;

const setBackoff = () => {
  backoffMs = backoffMs === 0 ? 1000 : Math.min(backoffMs * 2, 16000);
  backoffUntil = Date.now() + backoffMs;
};

const clearBackoff = () => {
  backoffMs = 0;
  backoffUntil = 0;
};

const popBatch = (): LogEventDto[] => {
  const batch = buffer.slice(0, MAX_BATCH_SIZE);
  buffer = buffer.slice(batch.length);
  return batch;
};

/** 토큰이 없거나 401이면 다시 보내도 받지 않으므로 버린다 */
const shouldDropOnError = (err: unknown): boolean => {
  if (err instanceof Error && err.message === MISSING_TOKEN) return true;
  return axios.isAxiosError(err) && err.response?.status === 401;
};

/**
 * 모은 이벤트를 /api/logs로 보낸다.
 * 실패하면 토큰이 없거나 401일 때는 버리고, 그 밖의 오류(네트워크, 서버)는 되돌려 놓고 기다렸다 다시 보낸다.
 */
const flushLogs = async () => {
  if (isFlushing || buffer.length === 0) return;

  if (!canFlushNow()) {
    scheduleFlush(Math.max(500, backoffUntil - Date.now()));
    return;
  }

  isFlushing = true;
  const batch = popBatch();

  try {
    await logsClient.post('/logs', { events: batch });
    clearBackoff();
  } catch (err) {
    if (shouldDropOnError(err)) {
      clearBackoff();
    } else {
      buffer = [...batch, ...buffer];
      dropOldestIfOverflow();
      setBackoff();
    }
  } finally {
    isFlushing = false;

    if (buffer.length > 0) {
      if (canFlushNow() && buffer.length >= FLUSH_SIZE) void flushLogs();
      else scheduleFlush();
    }
  }
};

/** 이벤트를 모아 두고, 충분히 모였거나 시간이 지나면 보낸다 */
export const enqueueLog = (event: LogEventDto) => {
  if (typeof window === 'undefined') return;
  if (approxBytes(event) > MAX_EVENT_BYTES) return;

  buffer.push(event);
  dropOldestIfOverflow();

  if (!canFlushNow()) {
    scheduleFlush(Math.max(500, backoffUntil - Date.now()));
    return;
  }

  if (buffer.length >= FLUSH_SIZE) {
    void flushLogs();
    return;
  }

  scheduleFlush();
};

const nowIso = () => new Date().toISOString();

/**
 * 게시글 상세에서 모은 것
 * - dwellMs: 머무른 시간
 * - playedMusicCount: 재생한 곡 수
 * - listenMsByMusic: 곡별 들은 시간 { musicId: ms }
 */
export const makePostDetailLog = (params: {
  postId: string;
  dwellMs: number;
  playedMusicCount: number;
  listenMsByMusic: Record<string, number>;
}): LogEventDto => ({
  eventType: 'POST_DETAIL_SUMMARY',
  source: 'fe_ux',
  occurredAt: nowIso(),
  targetPostId: params.postId,
  meta: {
    dwellMs: Math.max(0, Math.round(params.dwellMs)),
    playedMusicCount: Math.max(0, Math.round(params.playedMusicCount)),
    listenMsByMusic: params.listenMsByMusic ?? {},
  },
});

/** 플레이어에서 곡을 보관함에 담았다 */
export const makeArchiveAddMusicLog = ({ musicIds }: { musicIds: string[] }): LogEventDto => ({
  eventType: 'ARCHIVE_ADD_MUSICS',
  source: 'fe_ux',
  occurredAt: nowIso(),
  meta: { musicIds, count: musicIds.length },
});

/** 플레이어에서 곡으로 추천 글을 쓰기 시작했다 */
export const makePostAddMusicLog = ({ musicIds }: { musicIds: string[] }): LogEventDto => ({
  eventType: 'POST_ADD_MUSICS',
  source: 'fe_ux',
  occurredAt: nowIso(),
  meta: { musicIds, count: musicIds.length },
});
