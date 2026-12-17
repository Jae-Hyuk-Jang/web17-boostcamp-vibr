import React from 'react';
import Image from 'next/image';
import { Music as MusicIcon } from 'lucide-react';
import type { MusicResponseDto as Music } from '@repo/dto';
import TickerText from '@/components/ui/TickerText';
import ListRowControls from '@/components/ui/ListRowControls';

type Props = {
  musics: Music[];
  onRemove: (id: string) => void;
  onMove: (index: number, direction: 'up' | 'down') => void;
};

export const SelectedMusicList = ({ musics, onRemove, onMove }: Props) => {
  return (
    <div className="flex-1 min-w-0 flex flex-col">
      <label className="text-sm font-bold text-gray-1 mb-2 block">
        선택된 음악 <span className="text-accent-cyan">*</span> ({musics.length})
      </label>

      <div className="flex-1 flex flex-col border-2 border-primary/20 rounded-xl overflow-y-auto max-h-37.5 p-2 bg-gray-4/50 custom-scrollbar space-y-2 min-h-37.5">
        {musics.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-2">
            <MusicIcon className="w-8 h-8 mb-2 opacity-50" />
            <span className="text-sm font-medium">검색 또는 내 보관함에서 추가해주세요</span>
          </div>
        ) : (
          musics.map((music, idx) => (
            <div key={music.id} className="flex items-center bg-white p-2 rounded-lg border border-primary/10 shadow-sm">
              <Image src={music.albumCoverUrl} alt="art" width={40} height={40} className="w-10 h-10 object-cover shrink-0" />

              <div className="ml-3 flex-1 min-w-0">
                <TickerText text={music.title} className="text-sm font-bold text-primary" />
                <TickerText text={music.artistName} className="text-xs text-gray-1" />
              </div>

              <ListRowControls
                isFirst={idx === 0}
                isLast={idx === musics.length - 1}
                onMoveUp={() => onMove(idx, 'up')}
                onMoveDown={() => onMove(idx, 'down')}
                onRemove={() => onRemove(music.id)}
                removeLabel="곡 빼기"
                className="ml-2"
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
};
