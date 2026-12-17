'use client';

import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'react-toastify';

import { MODAL_TYPES, useModalProps, useModalStore } from '@/stores/useModalStore';
import { useAddPlaylistMusics, useCreatePlaylist, usePlaylists } from '@/queries/playlist';

import type { MusicRequestDto, MusicResponseDto as Music } from '@repo/dto';
import { PlaylistBriefItem } from '@/components/playlist';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ModalShell from '@/components/ui/ModalShell';
import StateMessage from '@/components/ui/StateMessage';

const toMusicRequestDto = (m: Music): MusicRequestDto => ({
  id: m.id,
  trackUri: m.trackUri,
  provider: m.provider,
  albumCoverUrl: m.albumCoverUrl,
  title: m.title,
  artistName: m.artistName,
  durationMs: m.durationMs,
});

const dedupeById = (musics: Music[]): Music[] => {
  const seen = new Set<string>();
  const out: Music[] = [];
  for (const m of musics) {
    if (seen.has(m.id)) continue;
    seen.add(m.id);
    out.push(m);
  }
  return out;
};

export default function PlaylistPickerModal() {
  const closeModal = useModalStore((s) => s.closeModal);
  const modalProps = useModalProps(MODAL_TYPES.PLAYLIST_PICKER);
  const isEnabled = modalProps !== null;
  const createPlaylist = useCreatePlaylist();
  const addMusics = useAddPlaylistMusics();

  const musics = modalProps?.musics;
  const hasMusics = Boolean(musics && musics.length > 0);

  const { data: playlists = [], isLoading, isError } = usePlaylists(isEnabled && hasMusics);
  const [submitErrorMsg, setSubmitErrorMsg] = useState<string | null>(null);
  const errorMsg = submitErrorMsg ?? (isError ? '플레이리스트 목록을 불러오지 못했습니다.' : null);

  const [submittingPlaylistId, setSubmittingPlaylistId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const isSubmittable = hasMusics && !submittingPlaylistId && !isCreating;

  useEffect(() => {
    if (!isEnabled) return;
    if (!hasMusics) closeModal();
  }, [isEnabled, hasMusics, closeModal]);

  const handleSaveResultToast = (addedCount: number) => {
    if (addedCount === 0) toast.info('이미 플레이리스트에 있는 곡이에요.');
    else toast.success('보관함에 저장했어요.');
  };

  const saveToPlaylist = async (playlistId: string) => {
    if (!musics || musics.length === 0) return;

    const unique = dedupeById(musics);
    const req = unique.map(toMusicRequestDto);

    // 편집 모달과 같은 훅이라, 이미 열려 있는 플레이리스트 상세와 보관함 목록도 함께 갱신된다(#289)
    const res = await addMusics.mutateAsync({ playlistId, musics: req });

    const addedCount = Array.isArray(res.addedMusics) ? res.addedMusics.length : 0;
    handleSaveResultToast(addedCount);

    closeModal();
  };

  const handleSelect = async (playlistId: string) => {
    if (!isSubmittable) return;

    setSubmittingPlaylistId(playlistId);
    setSubmitErrorMsg(null);

    try {
      await saveToPlaylist(playlistId);
    } catch {
      // 실패 토스트는 공용 오류 처리가 띄우고, 모달 안에는 안내 문구를 남긴다
      setSubmitErrorMsg('플레이리스트에 저장하지 못했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
      setSubmittingPlaylistId(null);
    }
  };

  const handleCreateAndSave = async () => {
    if (!isSubmittable) return;

    setIsCreating(true);
    setSubmitErrorMsg(null);

    try {
      const created = await createPlaylist.mutateAsync();
      await saveToPlaylist(created.id);
    } catch {
      // 실패 토스트는 공용 오류 처리가 띄우고, 모달 안에는 안내 문구를 남긴다
      setSubmitErrorMsg('새 플레이리스트를 만들지 못했습니다.');
    } finally {
      setIsCreating(false);
    }
  };

  if (!isEnabled) return null;

  return (
    <ModalShell onClose={closeModal} title="플레이리스트 선택">
      <div className="px-6 py-3 border-b border-gray-100">
        <Button variant="secondary" onClick={() => void handleCreateAndSave()} disabled={!isSubmittable} className="w-full">
          <Plus />
          {isCreating ? '생성/저장 중…' : '새 플레이리스트 만들고 저장'}
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
        {isLoading ? (
          <LoadingSpinner hStyle="py-10" />
        ) : errorMsg ? (
          <StateMessage title={errorMsg} />
        ) : playlists.length === 0 ? (
          <StateMessage title="플레이리스트가 없습니다." />
        ) : (
          <ul className="space-y-1">
            {playlists.map((pl) => (
              <li key={pl.id}>
                <PlaylistBriefItem
                  brief={pl}
                  isDisabled={!isSubmittable}
                  busyLabel={submittingPlaylistId === pl.id ? '저장 중…' : undefined}
                  onSelect={(id) => void handleSelect(id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="px-6 py-4 border-t border-gray-100 text-[11px] text-gray-2">저장할 플레이리스트를 선택하세요.</div>
    </ModalShell>
  );
}
