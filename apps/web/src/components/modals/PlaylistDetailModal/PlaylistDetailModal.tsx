import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import ModalShell from '@/components/ui/ModalShell';
import ModalPanel from '@/components/ui/ModalPanel';
import { MusicPickerSearch } from '@/components/search';
import { useAddPlaylistMusics, usePlaylistDetail } from '@/queries/playlist';
import { useModalStore } from '@/stores';
import { Header } from './Header';
import { SongList } from './SongList';

/**
 * 플레이리스트 상세 모달. 하위 컴포넌트가 서버 데이터를 각자 쿼리 훅으로 읽고, 화면 상태도 쓰는 곳이 가진다
 * (제목 편집과 삭제 확인은 Header, 곡 선택과 순서는 SongList, 검색어는 여기). 나눠 쓰는 화면 상태가 없어 넘기는 것은 id뿐이다.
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
    <ModalShell
      onClose={closeModal}
      ariaLabel="플레이리스트 상세"
      className="flex items-center justify-center bg-primary/40 backdrop-blur-sm p-4 animate-fade-in"
    >
      <ModalPanel className="w-full max-w-lg shadow-[8px_8px_0px_0px_#00214D] max-h-[85vh]">
        <Header playlistId={playlistId} />

        {/* Search Dropdown Area */}
        <div className="border-b-2 border-primary bg-accent/10 p-4 animate-fade-in">
          <MusicPickerSearch
            query={musicQuery}
            onQueryChange={setMusicQuery}
            // 곡 추가는 서버가 저장한 곡(id 포함)을 받은 뒤에만 반영된다(useAddPlaylistMusics)
            onSelect={(music) => addMusics.mutate({ playlistId, musics: [{ ...music, id: undefined }] })}
            placeholder="추가할 음악 검색..."
          />
        </div>

        <SongList playlistId={playlistId} />
      </ModalPanel>
    </ModalShell>
  );
}
