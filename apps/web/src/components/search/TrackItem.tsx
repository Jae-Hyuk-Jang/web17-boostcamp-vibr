'use client';

import { Box, Plus } from 'lucide-react';

import useMusicActions from '@/hooks/useMusicActions';
import { ContentSearchMode } from '@/hooks/search/search.types';
import type { MusicResponseDto as Music } from '@repo/dto';
import AlbumCover from '@/ui/AlbumCover';
import ListRow from '@/ui/ListRow';
import Button from '@/ui/Button';

interface TrackItemProps {
  mode: ContentSearchMode;
  item: Music;
}

export default function TrackItem({ mode, item }: TrackItemProps) {
  /** 재생 / 작성 모달 / 보관함 선택 */
  const { addMusicToPlayer, openWriteModal, addToArchive } = useMusicActions();

  const isVideo = mode === 'video';

  return (
    <ListRow
      media={<AlbumCover src={item.albumCoverUrl} size={isVideo ? 'wide' : 'lg'} />}
      title={item.title}
      subtitle={item.artistName}
      actionTitle="재생"
      onClick={() => void addMusicToPlayer(item)}
      after={
        <>
          <Button variant="secondary" size="icon-sm" onClick={() => void addToArchive([item])} aria-label="보관함에 추가">
            <Box />
          </Button>
          <Button variant="secondary" size="icon-sm" onClick={() => void openWriteModal([item])} aria-label="추천 글 작성">
            <Plus />
          </Button>
        </>
      }
    />
  );
}
