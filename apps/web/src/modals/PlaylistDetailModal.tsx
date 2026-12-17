'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { GripVertical, Music, Pencil, Play, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import type { GetPlaylistDetailResDto, MusicResponseDto } from '@repo/dto';

import { PlaylistTitleForm } from '@/components/playlist';
import { MusicPickerResults } from '@/components/search';
import { DEFAULT_IMAGES } from '@/constants';
import { useDragReorder } from '@/hooks/useDragReorder';
import { useAddPlaylistMusics, usePlaylistDetail, useUpdatePlaylistMusics } from '@/queries/playlist';
import { useModalStore, usePlayerStore } from '@/stores';
import Button from '@/ui/Button';
import Checkbox from '@/ui/Checkbox';
import ListRow from '@/ui/ListRow';
import ListRowControls from '@/ui/ListRowControls';
import ModalShell from '@/ui/ModalShell';
import SearchField from '@/ui/SearchField';
import StateMessage from '@/ui/StateMessage';
import { moveItem } from '@/utils';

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
      <PlaylistSummary playlist={playlist} />

      <div className="space-y-2 border-b-2 border-primary p-4">
        <SearchField value={musicQuery} onChange={setMusicQuery} placeholder="추가할 음악 검색..." />
        <MusicPickerResults
          query={musicQuery}
          // 곡 추가는 서버가 저장한 곡(id 포함)을 받은 뒤에만 반영된다(useAddPlaylistMusics)
          onSelect={(music) => addMusics.mutate({ playlistId, musics: [{ ...music, id: undefined }] })}
        />
      </div>

      <PlaylistSongs playlist={playlist} />
    </ModalShell>
  );
}

type Props = {
  playlist: GetPlaylistDetailResDto;
};

/** 표지, 제목(이름 변경), 전체 재생 */
function PlaylistSummary({ playlist: { id, title, musics } }: Props) {
  const playAll = usePlayerStore((s) => s.playAll);
  const [isEditingTitle, setIsEditingTitle] = useState(false);

  return (
    <div className="flex items-center space-x-6 border-b-2 border-primary p-6">
      <div className="relative w-28 h-28 shrink-0">
        <div className="absolute inset-0 bg-primary translate-x-1 translate-y-1"></div>
        <Image src={musics[0]?.albumCoverUrl || DEFAULT_IMAGES.ALBUM} alt={title} fill sizes="112px" className="object-cover z-10" />
        <div className="absolute -bottom-2 -right-2 z-20 bg-accent-pink text-white text-xs font-bold px-2 py-0.5 rounded-full border border-primary">
          {musics.length}곡
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 mb-1">
          {isEditingTitle ? (
            <PlaylistTitleForm playlistId={id} title={title} onClose={() => setIsEditingTitle(false)} hasButtons className="text-2xl" />
          ) : (
            <>
              <h2 className="text-2xl font-black text-primary leading-tight">{title}</h2>
              {/* 삭제는 보관함 목록의 메뉴에서만 한다. 모달 위에 확인창을 또 띄우지 않으려는 것(모달은 한 번에 하나) */}
              <Button variant="ghost" size="icon-sm" onClick={() => setIsEditingTitle(true)} aria-label="이름 변경">
                <Pencil />
              </Button>
            </>
          )}
        </div>
        <p className="text-sm font-bold text-gray-500 mb-3">Created by Me</p>
        <Button size="sm" className="w-full" onClick={() => playAll(musics)} disabled={musics.length === 0}>
          <Play className="fill-current" />
          재생
        </Button>
      </div>
    </div>
  );
}

/** 곡 목록. 순서를 바꾸고, 여러 곡을 골라 지운다 */
function PlaylistSongs({ playlist: { id: playlistId, musics: songs } }: Props) {
  const playMusic = usePlayerStore((s) => s.playMusic);
  const updateMusics = useUpdatePlaylistMusics();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // 순서 변경과 삭제는 화면에 바로 반영되고, 실패해도 되돌리지 않는다(useUpdatePlaylistMusics)
  const saveSongs = (musics: MusicResponseDto[]) => updateMusics.mutate({ playlistId, musics });
  const moveSong = (from: number, to: number) => saveSongs(moveItem(songs, from, to));
  const getDragProps = useDragReorder(moveSong);

  const handleToggleSelect = (id: string) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));

  const handleDeleteSelected = () => {
    setSelectedIds([]);
    saveSongs(songs.filter((song) => !selectedIds.includes(song.id)));
  };

  return (
    <>
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between px-6 py-2 bg-accent-pink/10 border-b border-accent-pink/20">
          <span className="text-xs font-bold text-accent-pink">{selectedIds.length}개 선택됨</span>
          <Button variant="danger" size="sm" onClick={handleDeleteSelected}>
            <Trash2 />
            삭제하기
          </Button>
        </div>
      )}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-white p-2">
        {songs.length === 0 ? (
          <StateMessage icon={Music} title="음악을 추가해보세요" />
        ) : (
          <ul className="space-y-1">
            {songs.map((song, index) => (
              <ListRow
                key={song.id}
                {...getDragProps(index)}
                before={
                  <>
                    <GripVertical aria-hidden className="size-4 cursor-grab text-gray-2 active:cursor-grabbing" />
                    <Checkbox
                      checked={selectedIds.includes(song.id)}
                      onChange={() => handleToggleSelect(song.id)}
                      aria-label={`${song.title} 선택`}
                    />
                  </>
                }
                media={
                  <div className="relative size-10 shrink-0">
                    <Image src={song.albumCoverUrl} alt="" fill sizes="40px" className="object-cover" />
                    <div className="absolute inset-0 flex items-center justify-center transition-colors group-hover:bg-black/30">
                      <Play className="size-4 fill-current text-white opacity-0 group-hover:opacity-100" />
                    </div>
                  </div>
                }
                title={song.title}
                subtitle={song.artistName}
                actionTitle="재생"
                onClick={() => playMusic(song)}
                after={<ListRowControls index={index} count={songs.length} onMove={moveSong} />}
              />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
