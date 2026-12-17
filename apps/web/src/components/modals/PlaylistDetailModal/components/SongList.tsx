import { usePlayerStore } from '@/stores';
import type { MusicResponseDto } from '@repo/dto';
import { CheckSquare, ChevronDown, ChevronUp, GripVertical, Music, Play, Square } from 'lucide-react';
import Image from 'next/image';
import type { DragEvent } from 'react';
import { useState } from 'react';

import TickerText from '@/components/ui/TickerText';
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
    <li
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={`group flex items-center p-2 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-200 transition-colors ${
        isDragOver ? 'border-accent-cyan bg-accent-cyan/10' : ''
      }`}
    >
      <span className="mr-2 text-gray-300 cursor-grab active:cursor-grabbing" aria-label="drag-handle">
        <GripVertical className="w-4 h-4" />
      </span>
      {/* Checkbox (Left) */}
      <button onClick={() => toggleSelectSong(song.id)} className="mr-3 text-gray-300 hover:text-primary transition-colors">
        {isChecked ? <CheckSquare className="w-5 h-5 text-accent-pink" /> : <Square className="w-5 h-5" />}
      </button>

      {/* Song Info (Click to play individual) */}
      <div className="flex items-center flex-1 min-w-0 cursor-pointer" onClick={() => playMusic(song)}>
        <div className="relative w-10 h-10 mr-3 shrink-0">
          <Image src={song.albumCoverUrl} alt="cover" fill className="object-cover" />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 flex items-center justify-center transition-colors">
            <Play className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 fill-current drop-shadow-md" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <TickerText text={song.title} className="text-sm font-bold text-primary" />
          <TickerText text={song.artistName} className="text-xs text-gray-500" />
        </div>
      </div>

      {/* Reorder Controls (Right) */}
      <div className="flex flex-col ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => moveSong(idx, 'up')} disabled={idx === 0} className="p-0.5 hover:text-accent disabled:opacity-20">
          <ChevronUp className="w-3 h-3" />
        </button>
        <button onClick={() => moveSong(idx, 'down')} disabled={isLast} className="p-0.5 hover:text-accent disabled:opacity-20">
          <ChevronDown className="w-3 h-3" />
        </button>
      </div>
    </li>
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
          <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-60">
            <Music className="w-12 h-12 mb-2" />
            <span className="font-bold">음악을 추가해보세요</span>
          </div>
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
