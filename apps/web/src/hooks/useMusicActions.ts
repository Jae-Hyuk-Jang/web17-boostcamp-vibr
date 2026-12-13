'use client';

import { MODAL_TYPES, useModalStore, usePlayerStore } from '@/stores';
import type { MusicResponseDto as Music } from '@repo/dto';
import { useRegisterMusics } from '@/queries/music';

/**
 * NOTE:
 * - 검색(iTunes) 결과는 id가 외부 trackId일 수 있음
 * - 서버에서 upsert 후 반환된 DB UUID를 받아 플레이어/모달에서 사용
 * - 등록에 실패하면 이어지는 동작(재생, 모달 열기)을 하지 않는다. 실패 알림은 공용 오류 처리가 한 번 띄운다
 */
export default function useMusicActions() {
  const playMusic = usePlayerStore((s) => s.playMusic);
  const openModal = useModalStore((s) => s.openModal);
  const { mutateAsync: registerMusics } = useRegisterMusics();

  /** 곡들을 DB에 보장한다. 실패하면 null */
  const ensureMusicsInDb = async (tracks: Music[]): Promise<Music[] | null> => {
    // 중복(동일 id) 최소화 + 순서 유지
    const seen = new Set<string>();
    const unique = tracks.filter((t) => {
      const key = t.id ?? `${t.provider}:${t.trackUri}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    try {
      return await registerMusics(unique);
    } catch {
      return null;
    }
  };

  /** 곡 하나를 DB에 보장한다. 실패하면 null */
  const ensureMusicInDb = async (track: Music): Promise<Music | null> => {
    const ensured = await ensureMusicsInDb([track]);
    return ensured?.[0] ?? null;
  };

  /** 재생: DB에 보장 후 플레이어에 전달 */
  const addMusicToPlayer = async (track: Music) => {
    const ensured = await ensureMusicInDb(track);
    if (!ensured) return;
    playMusic(ensured);
  };

  /** 작성 모달(단일): DB에 보장 후 initialMusics(1개짜리 배열)로 전달 */
  const openWriteModalWithMusic = async (track: Music) => {
    const ensured = await ensureMusicInDb(track);
    if (!ensured) return;
    openModal(MODAL_TYPES.WRITE, { initialMusics: [ensured] });
  };

  /** 보관함 저장(단일): music DB에 보장 후 플레이리스트 선택 모달 오픈 */
  const addMusicToArchive = async (track: Music) => {
    const ensured = await ensureMusicInDb(track);
    if (!ensured) return;
    openModal(MODAL_TYPES.PLAYLIST_PICKER, { musics: [ensured] });
  };

  /** 작성 모달(큐 전체) */
  const openWriteModalWithQueue = async (tracks: Music[]) => {
    const ensured = await ensureMusicsInDb(tracks);
    if (!ensured || ensured.length === 0) return;
    openModal(MODAL_TYPES.WRITE, { initialMusics: ensured });
  };

  /** 보관함 저장(큐 전체) */
  const addQueueToArchive = async (tracks: Music[]) => {
    const ensured = await ensureMusicsInDb(tracks);
    if (!ensured || ensured.length === 0) return;
    openModal(MODAL_TYPES.PLAYLIST_PICKER, { musics: ensured });
  };

  return {
    ensureMusicInDb,
    addMusicToPlayer,
    openWriteModalWithMusic,
    addMusicToArchive,
    openWriteModalWithQueue,
    addQueueToArchive,
  };
}
