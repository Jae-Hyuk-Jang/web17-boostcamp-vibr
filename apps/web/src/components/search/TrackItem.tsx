'use client';

import { Box, Plus } from 'lucide-react';
import Image from 'next/image';

import { useModalStore, MODAL_TYPES } from '@/stores';
import { useMusicActions } from '@/hooks';
import { ContentSearchMode } from '@/hooks/search/search.types';
import type { MusicResponseDto as Music } from '@repo/dto';
import ListRow from '@/components/ui/ListRow';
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
    <ListRow
      media={
        <div className={`relative h-12 shrink-0 overflow-hidden bg-gray-4 ${isVideo ? 'aspect-video' : 'aspect-square'}`}>
          <Image src={item.albumCoverUrl} alt="" fill sizes={isVideo ? '86px' : '48px'} className="object-cover" />
        </div>
      }
      title={item.title}
      subtitle={item.artistName}
      actionTitle="재생"
      onClick={() => void addMusicToPlayer(item)}
      after={
        <>
          <Button variant="secondary" size="icon-sm" onClick={handleArchiveClick} aria-label="보관함에 추가" title="보관함에 추가">
            <Box />
          </Button>
          <Button variant="secondary" size="icon-sm" onClick={() => void handleWriteClick()} aria-label="추천 글 작성" title="추천 글 작성">
            <Plus />
          </Button>
        </>
      }
    />
  );
}
