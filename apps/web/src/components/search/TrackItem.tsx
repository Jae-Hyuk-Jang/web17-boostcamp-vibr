'use client';

import { Box, Plus } from 'lucide-react';
import Image from 'next/image';

import { useModalStore, MODAL_TYPES } from '@/stores';
import { useMusicActions } from '@/hooks';
import { ContentSearchMode } from '@/hooks/search/search.types';
import type { MusicResponseDto as Music } from '@repo/dto';
import TickerText from '@/components/ui/TickerText';
import Button from '@/components/ui/Button';

interface TrackItemProps {
  mode: ContentSearchMode;
  item: Music;
  isAuthenticated: boolean;
}

export default function TrackItem({ mode, item, isAuthenticated }: TrackItemProps) {
  const openModal = useModalStore((s) => s.openModal);

  /** 재생 / 작성 모달 / 보관함 선택 */
  const { addMusicToPlayer, openWriteModalWithMusic, addMusicToArchive } = useMusicActions();

  const handlePlayClick = async () => {
    await addMusicToPlayer(item);
  };

  const handleWriteClick = async () => {
    if (!isAuthenticated) {
      openModal(MODAL_TYPES.LOGIN);
      return;
    }
    await openWriteModalWithMusic(item);
  };

  const handleArchiveClick = () => {
    if (!isAuthenticated) {
      openModal(MODAL_TYPES.LOGIN);
      return;
    }
    addMusicToArchive(item);
  };

  const isVideo = mode === 'video';

  return (
    <div onClick={handlePlayClick} title="재생" className="w-full flex items-center p-3 rounded-xl cursor-pointer hover:bg-gray-4 transition-colors">
      <div className={`relative ${isVideo ? 'h-14 aspect-video' : 'h-12 aspect-square'} mr-4 shrink-0 overflow-hidden bg-gray-4`}>
        <Image src={item.albumCoverUrl} alt={item.title} fill sizes={isVideo ? '100px' : '48px'} className="object-cover" />
      </div>

      <div className="flex-1 min-w-0">
        <TickerText text={item.title} className="font-bold text-primary" />
        <TickerText text={item.artistName} className="text-xs text-gray-1" />
      </div>

      <div className="flex items-center gap-2 ml-3">
        <Button
          variant="secondary"
          size="icon-sm"
          onClick={(e) => {
            e.stopPropagation();
            handleArchiveClick();
          }}
          aria-label="보관함에 추가"
          title="보관함에 추가"
        >
          <Box />
        </Button>

        <Button
          variant="secondary"
          size="icon-sm"
          onClick={(e) => {
            e.stopPropagation();
            handleWriteClick();
          }}
          aria-label="추천 글 작성"
          title="추천 글 작성"
        >
          <Plus />
        </Button>
      </div>
    </div>
  );
}
