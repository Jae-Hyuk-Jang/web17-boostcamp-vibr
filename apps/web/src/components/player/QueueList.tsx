'use client';

import { Box, Plus, ListPlus, XCircle } from 'lucide-react';
import useMusicActions from '@/hooks/useMusicActions';
import { useDragReorder } from '@/hooks/useDragReorder';
import { usePlayerStore } from '@/stores';

// UX 로그

import AlbumCover from '@/ui/AlbumCover';
import Button from '@/ui/Button';
import ListRow from '@/ui/ListRow';
import ListRowControls from '@/ui/ListRowControls';
import StateMessage from '@/ui/StateMessage';
import styles from './QueueList.module.css';

export default function QueueList() {
  const queue = usePlayerStore((s) => s.queue);
  const currentMusicId = usePlayerStore((s) => s.currentMusic?.id ?? null);
  const onClear = usePlayerStore((s) => s.clearQueue);
  const onRemove = usePlayerStore((s) => s.removeFromQueue);
  const onMove = usePlayerStore((s) => s.moveTo);
  const onSelect = usePlayerStore((s) => s.selectMusic);

  const isEmpty = queue.length === 0;

  const { openWriteModal, addToArchive } = useMusicActions();
  const getDragProps = useDragReorder(onMove);

  const handleClearClick = () => {
    if (isEmpty) return;
    onClear();
  };

  return (
    <div className={styles.queue}>
      <div className={styles.header}>
        <h3 className={styles.title}>
          <ListPlus className={styles.titleIcon} />
          재생 목록
        </h3>

        <div className={styles.actions}>
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={() => void addToArchive(queue)}
            disabled={isEmpty}
            aria-label="현재 재생목록을 보관함에 추가"
          >
            <Box />
          </Button>

          <Button size="icon-sm" onClick={() => void openWriteModal(queue)} disabled={isEmpty} aria-label="현재 재생목록으로 추천 글 작성">
            <Plus />
          </Button>

          <Button variant="secondary" size="sm" onClick={handleClearClick} disabled={isEmpty} title={isEmpty ? '큐가 비어있습니다' : '전체 비우기'}>
            <XCircle />
            Clear
          </Button>
        </div>
      </div>

      {isEmpty ? (
        <StateMessage title="재생목록이 비어있습니다." description="음악을 추가하면 여기에서 관리할 수 있어요." />
      ) : (
        <ul className={styles.list}>
          {queue.map((music, index) => (
            <ListRow
              key={`${music.id}-${index}`}
              {...getDragProps(index)}
              isActive={currentMusicId === music.id}
              before={<span className={styles.index}>{index + 1}</span>}
              media={<AlbumCover src={music.albumCoverUrl} />}
              title={music.title}
              subtitle={music.artistName}
              actionTitle="재생"
              onClick={() => onSelect(music)}
              after={<ListRowControls index={index} count={queue.length} onMove={onMove} onRemove={() => onRemove(music.id)} removeLabel="삭제" />}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
