'use client';

import { MODAL_TYPES, useModalStore, usePlayerStore } from '@/stores';
import type { MusicResponseDto as Music } from '@repo/dto';
import { enqueueLog, makeAddMusicsLog } from '@/services/api/internal/log';
import { useRegisterMusics } from '@/services/cache/music';
import { uniqueById } from '@/utils';
import { useRequireLogin, useWaitForLogin } from './useAuthMe';

/**
 * 곡으로 하는 일(재생, 보관함에 담기, 글쓰기). 플레이어, 재생목록, 검색 결과가 함께 쓴다.
 * - 검색 결과의 id는 외부 id(iTunes 트랙 번호, YouTube 영상 id)라서, 먼저 서버에 등록하고 받은 곡(DB id)으로 넘긴다
 * - 등록에 실패하면 이어지는 동작을 하지 않는다. 실패 알림은 공용 오류 처리가 한 번 띄운다
 * - 보관함에 담기와 글쓰기는 로그인해야 한다. 로그인하지 않았으면 로그인 창을 연다
 * - 보관함에 담기와 글쓰기는 창을 열 때 사용 기록을 남긴다. 부르는 곳(플레이어, 재생목록, 검색 결과)이 여럿이라 여기서 한 번 남긴다
 * - 곡 등록도 로그인해야 한다. 재생은 로그인하지 않아도 되므로, 로그인하지 않았으면 곡을 등록하지 않고 그대로 재생한다.
 *   게스트의 재생 큐는 이 탭에만 남고 서버에 저장하지 않아서 DB의 곡이 아니어도 된다
 */
export default function useMusicActions() {
  const playMusic = usePlayerStore((s) => s.playMusic);
  const openModal = useModalStore((s) => s.openModal);
  const requireLogin = useRequireLogin();
  const waitForLogin = useWaitForLogin();
  const { mutateAsync: registerMusics } = useRegisterMusics();

  /** 곡들을 DB에 보장한다. 실패하면 null */
  const ensureMusicsInDb = async (tracks: Music[]): Promise<Music[] | null> => {
    try {
      return await registerMusics(uniqueById(tracks));
    } catch {
      return null;
    }
  };

  /** 곡 하나를 DB에 보장한다. 실패하면 null */
  const ensureMusicInDb = async (track: Music): Promise<Music | null> => {
    const ensured = await ensureMusicsInDb([track]);
    return ensured?.[0] ?? null;
  };

  /** 재생: 로그인했으면 DB에 보장 후 플레이어에 전달(재생 큐를 서버에 저장하려면 DB의 곡이어야 한다) */
  const addMusicToPlayer = async (track: Music) => {
    if (!(await waitForLogin())) {
      playMusic(track);
      return;
    }
    const ensured = await ensureMusicInDb(track);
    if (!ensured) return;
    playMusic(ensured);
  };

  /** 이 곡들로 추천 글쓰기 창을 열고, 사용 기록을 남긴다 */
  const openWriteModal = async (tracks: Music[]) => {
    if (!(await requireLogin()) || tracks.length === 0) return;
    const ensured = await ensureMusicsInDb(tracks);
    if (!ensured || ensured.length === 0) return;
    enqueueLog(makeAddMusicsLog('POST_ADD_MUSICS', ensured));
    openModal(MODAL_TYPES.WRITE, { initialMusics: ensured });
  };

  /** 이 곡들을 담을 보관함을 고르는 창을 열고, 사용 기록을 남긴다 */
  const addToArchive = async (tracks: Music[]) => {
    if (!(await requireLogin()) || tracks.length === 0) return;
    const ensured = await ensureMusicsInDb(tracks);
    if (!ensured || ensured.length === 0) return;
    enqueueLog(makeAddMusicsLog('ARCHIVE_ADD_MUSICS', ensured));
    openModal(MODAL_TYPES.PLAYLIST_PICKER, { musics: ensured });
  };

  return { ensureMusicInDb, addMusicToPlayer, openWriteModal, addToArchive };
}
