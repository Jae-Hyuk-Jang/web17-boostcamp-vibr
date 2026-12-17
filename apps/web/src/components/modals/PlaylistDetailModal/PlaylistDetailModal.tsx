import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import ModalShell from '@/components/ui/ModalShell';
import SearchField from '@/components/ui/SearchField';
import { MusicPickerResults } from '@/components/search';
import { useAddPlaylistMusics, usePlaylistDetail } from '@/queries/playlist';
import { useModalStore } from '@/stores';
import { Header } from './Header';
import { SongList } from './SongList';

/**
 * 플레이리스트 상세 모달. 하위 컴포넌트가 서버 데이터를 각자 쿼리 훅으로 읽고, 화면 상태도 쓰는 곳이 가진다
 * (제목 편집은 Header, 곡 선택과 순서는 SongList, 검색어는 여기). 나눠 쓰는 화면 상태가 없어 넘기는 것은 id뿐이다.
 */
export default function PlaylistDetailModal({ playlistId }: { playlistId: string }) {
  const closeModal = useModalStore((s) => s.closeModal);
  const { data: playlist, isError } = usePlaylistDetail(playlistId);
  const addMusics = useAddPlaylistMusics();
  const [musicQuery, setMusicQuery] = useState('');

  useEffect(() => {
    if (isError) toast.error('플레이리스트 정보를 불러오지 못했습니다.');
  }, [isError]);

  // 처음 받기 전(또는 받지 못했으면)에는 그리지 않는다
  if (!playlist) return null;

  return (
    <ModalShell onClose={closeModal} ariaLabel="플레이리스트 상세" size="md">
      <Header playlistId={playlistId} />

      <div className="space-y-2 border-b-2 border-primary p-4">
        <SearchField value={musicQuery} onChange={setMusicQuery} placeholder="추가할 음악 검색..." />
        <MusicPickerResults
          query={musicQuery}
          // 곡 추가는 서버가 저장한 곡(id 포함)을 받은 뒤에만 반영된다(useAddPlaylistMusics)
          onSelect={(music) => addMusics.mutate({ playlistId, musics: [{ ...music, id: undefined }] })}
        />
      </div>

      <SongList playlistId={playlistId} />
    </ModalShell>
  );
}
