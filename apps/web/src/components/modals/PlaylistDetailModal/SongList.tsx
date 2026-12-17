import { usePlayerStore } from '@/stores';
import type { MusicResponseDto } from '@repo/dto';
import { GripVertical, Music, Play } from 'lucide-react';
import Image from 'next/image';
import type { DragEvent } from 'react';
import { useState } from 'react';

import Checkbox from '@/components/ui/Checkbox';
import ListRow from '@/components/ui/ListRow';
import ListRowControls from '@/components/ui/ListRowControls';
import StateMessage from '@/components/ui/StateMessage';
import { usePlaylistDetail, useUpdatePlaylistMusics } from '@/queries/playlist';
import { reorder } from '@/utils';
import { Toolbar } from './Toolbar';

function SongItem({
  song,
  idx,
  isLast,
  isChecked,
  isDragOver,
  toggleSelectSong,
  moveSong,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: {
  song: MusicResponseDto;
  idx: number;
  isLast: boolean;
  isChecked: boolean;
  isDragOver: boolean;
  toggleSelectSong: (musicId: string) => void;
  moveSong: (index: number, direction: 'up' | 'down') => void;
  onDragStart: (event: DragEvent<HTMLLIElement>) => void;
  onDragOver: (event: DragEvent<HTMLLIElement>) => void;
  onDrop: (event: DragEvent<HTMLLIElement>) => void;
  onDragEnd: (event: DragEvent<HTMLLIElement>) => void;
}) {
  const playMusic = usePlayerStore((s) => s.playMusic);

  return (
    <ListRow
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={isDragOver ? 'border-accent-cyan bg-accent-cyan/10' : undefined}
      before={
        <>
          <GripVertical aria-hidden className="size-4 cursor-grab text-gray-2 active:cursor-grabbing" />
          <Checkbox checked={isChecked} onChange={() => toggleSelectSong(song.id)} aria-label={`${song.title} 선택`} />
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
      after={<ListRowControls isFirst={idx === 0} isLast={isLast} onMoveUp={() => moveSong(idx, 'up')} onMoveDown={() => moveSong(idx, 'down')} />}
    />
  );
}

type Props = {
  playlistId: string;
};

export function SongList({ playlistId }: Props) {
  const { data: playlist } = usePlaylistDetail(playlistId);
  const updateMusics = useUpdatePlaylistMusics();
  const songs = playlist?.musics ?? [];

  const [selectedSongIds, setSelectedSongIds] = useState<Set<string>>(new Set());
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const toggleSelectSong = (songId: string) => {
    const nextSelected = new Set(selectedSongIds);
    if (nextSelected.has(songId)) nextSelected.delete(songId);
    else nextSelected.add(songId);
    setSelectedSongIds(nextSelected);
  };

  // 곡 순서 변경·곡 삭제는 화면에 바로 반영되고, 실패해도 되돌리지 않는다(사용자 확인, useUpdatePlaylistMusics)
  const saveSongs = (nextSongs: MusicResponseDto[]) => {
    updateMusics.mutate({ playlistId, musics: nextSongs });
  };

  const handleDeleteSelected = () => {
    const nextSongs = songs.filter((s) => !selectedSongIds.has(s.id));
    setSelectedSongIds(new Set());
    saveSongs(nextSongs);
  };

  const moveSong = (index: number, direction: 'up' | 'down') => {
    saveSongs(reorder(songs, index, direction));
  };

  const moveSongTo = (from: number, to: number) => {
    if (from === to) return;
    if (from < 0 || from >= songs.length) return;
    if (to < 0 || to >= songs.length) return;

    const nextSongs = [...songs];
    const [item] = nextSongs.splice(from, 1);
    if (!item) return;
    nextSongs.splice(to, 0, item);
    saveSongs(nextSongs);
  };

  const handleDragStart = (event: DragEvent<HTMLLIElement>, index: number) => {
    setDragIndex(index);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (event: DragEvent<HTMLLIElement>, index: number) => {
    event.preventDefault();
    setDragOverIndex(index);
    event.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (event: DragEvent<HTMLLIElement>, index: number) => {
    event.preventDefault();
    const from = dragIndex ?? Number(event.dataTransfer.getData('text/plain'));
    if (!Number.isFinite(from)) {
      setDragIndex(null);
      setDragOverIndex(null);
      return;
    }
    if (from !== index) moveSongTo(from, index);
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  // 툴바는 목록 위, 패널 안에서 목록과 형제로 그린다(스크롤 영역 밖)
  return (
    <>
      {selectedSongIds.size > 0 && <Toolbar selectedCount={selectedSongIds.size} onDeleteSelected={handleDeleteSelected} />}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-white p-2">
        {songs.length === 0 ? (
          <StateMessage icon={Music} title="음악을 추가해보세요" />
        ) : (
          <ul className="space-y-1">
            {songs.map((song, idx) => (
              <SongItem
                key={song.id}
                song={song}
                idx={idx}
                isLast={idx === songs.length - 1}
                isChecked={selectedSongIds.has(song.id)}
                isDragOver={dragOverIndex === idx}
                toggleSelectSong={toggleSelectSong}
                moveSong={moveSong}
                onDragStart={(event) => handleDragStart(event, idx)}
                onDragOver={(event) => handleDragOver(event, idx)}
                onDrop={(event) => handleDrop(event, idx)}
                onDragEnd={handleDragEnd}
              />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
