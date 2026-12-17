import Image from 'next/image';
import { Music as MusicIcon } from 'lucide-react';
import type { MusicResponseDto as Music } from '@repo/dto';
import ListRow from '@/components/ui/ListRow';
import ListRowControls from '@/components/ui/ListRowControls';
import StateMessage from '@/components/ui/StateMessage';

type Props = {
  musics: Music[];
  onRemove: (id: string) => void;
  onMove: (index: number, direction: 'up' | 'down') => void;
};

export const SelectedMusicList = ({ musics, onRemove, onMove }: Props) => {
  return (
    <div className="flex-1 min-w-0 flex flex-col">
      <p className="text-sm font-bold text-gray-1 mb-2">
        선택된 음악 <span className="text-accent-cyan">*</span> ({musics.length})
      </p>

      <div className="h-37.5 overflow-y-auto rounded-xl border-2 border-primary/20 bg-gray-4/50 p-2 custom-scrollbar">
        {musics.length === 0 ? (
          <StateMessage icon={MusicIcon} title="검색 또는 내 보관함에서 추가해주세요" size="sm" />
        ) : (
          <ul className="space-y-2">
            {musics.map((music, idx) => (
              <ListRow
                key={music.id}
                className="border border-primary/10 bg-white shadow-sm"
                media={<Image src={music.albumCoverUrl} alt="" width={40} height={40} className="size-10 shrink-0 object-cover" />}
                title={music.title}
                subtitle={music.artistName}
                after={
                  <ListRowControls
                    isFirst={idx === 0}
                    isLast={idx === musics.length - 1}
                    onMoveUp={() => onMove(idx, 'up')}
                    onMoveDown={() => onMove(idx, 'down')}
                    onRemove={() => onRemove(music.id)}
                    removeLabel="곡 빼기"
                  />
                }
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
