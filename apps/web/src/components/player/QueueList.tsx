'use client';

import Image from 'next/image';
import { Box, Plus, ListPlus, XCircle, GripVertical } from 'lucide-react';
import { useMusicActions } from '@/hooks';
import { useAuthMe } from '@/hooks/auth/client';
import { useModalStore, MODAL_TYPES, usePlayerStore } from '@/stores';
import type { DragEvent } from 'react';
import { useState } from 'react';

// UX 로그
import { enqueueLog } from '@/utils/logQueue';
import { makeArchiveAddMusicLog, makePostAddMusicLog } from '@/utils/logEvents';

import Button from '@/components/ui/Button';
import ListRow from '@/components/ui/ListRow';
import ListRowControls from '@/components/ui/ListRowControls';
import StateMessage from '@/components/ui/StateMessage';

export default function QueueList() {
  const queue = usePlayerStore((s) => s.queue);
  const currentMusicId = usePlayerStore((s) => s.currentMusic?.id ?? null);
  const onClear = usePlayerStore((s) => s.clearQueue);
  const onRemove = usePlayerStore((s) => s.removeFromQueue);
  const onMoveUp = usePlayerStore((s) => s.moveUp);
  const onMoveDown = usePlayerStore((s) => s.moveDown);
  const onMove = usePlayerStore((s) => s.moveTo);
  const onSelect = usePlayerStore((s) => s.selectMusic);

  const isEmpty = queue.length === 0;

  const { isAuthenticated } = useAuthMe();
  const openModal = useModalStore((s) => s.openModal);

  const { openWriteModalWithQueue, addQueueToArchive } = useMusicActions();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleClearClick = () => {
    if (isEmpty) return;
    onClear();
  };

  const handleArchive = async () => {
    if (!isAuthenticated) {
      openModal(MODAL_TYPES.LOGIN);
      return;
    }
    if (isEmpty) return;

    // 큐 전체 보관함 저장 로그
    enqueueLog(makeArchiveAddMusicLog({ musicIds: queue.map((m) => m.id) }));

    await addQueueToArchive(queue);
  };

  const handleAdd = async () => {
    if (!isAuthenticated) {
      openModal(MODAL_TYPES.LOGIN);
      return;
    }
    if (isEmpty) return;

    // 큐 전체 포스트 추가 로그
    enqueueLog(makePostAddMusicLog({ musicIds: queue.map((m) => m.id) }));

    await openWriteModalWithQueue(queue);
  };

  return (
    <div className="flex-1 flex flex-col p-6 overflow-hidden bg-gray-4/30">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-black text-primary flex items-center gap-2">
          <ListPlus className="w-5 h-5 text-accent-pink" />
          재생 목록
        </h3>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={handleArchive}
            disabled={isEmpty}
            aria-label="현재 재생목록을 보관함에 추가"
            title="현재 재생목록을 보관함에 추가"
          >
            <Box />
          </Button>

          <Button
            size="icon-sm"
            onClick={handleAdd}
            disabled={isEmpty}
            aria-label="현재 재생목록으로 추천 글 작성"
            title="현재 재생목록으로 추천 글 작성"
          >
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
        <ul className="flex-1 overflow-y-auto space-y-2 pr-1">
          {queue.map((music, index) => {
            const handleDragStart = (event: DragEvent<HTMLLIElement>) => {
              setDragIndex(index);
              event.dataTransfer.effectAllowed = 'move';
              event.dataTransfer.setData('text/plain', String(index));
            };

            const handleDragOver = (event: DragEvent<HTMLLIElement>) => {
              event.preventDefault();
              setDragOverIndex(index);
              event.dataTransfer.dropEffect = 'move';
            };

            const handleDrop = (event: DragEvent<HTMLLIElement>) => {
              event.preventDefault();
              const from = dragIndex ?? Number(event.dataTransfer.getData('text/plain'));
              if (!Number.isFinite(from)) {
                setDragIndex(null);
                setDragOverIndex(null);
                return;
              }
              if (from !== index) onMove(from, index);
              setDragIndex(null);
              setDragOverIndex(null);
            };

            const handleDragEnd = () => {
              setDragIndex(null);
              setDragOverIndex(null);
            };

            return (
              <ListRow
                key={`${music.id}-${index}`}
                draggable
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onDragEnd={handleDragEnd}
                isActive={currentMusicId === music.id}
                className={dragOverIndex === index ? 'border-accent-cyan bg-accent-cyan/10' : undefined}
                before={
                  <>
                    <GripVertical aria-hidden className="size-4 cursor-grab text-gray-2 active:cursor-grabbing" />
                    <span className="w-6 text-center text-sm font-bold text-gray-1">{index + 1}</span>
                  </>
                }
                media={<Image src={music.albumCoverUrl} alt="" width={40} height={40} className="size-10 shrink-0 object-cover" />}
                title={music.title}
                subtitle={music.artistName}
                actionTitle="재생"
                onClick={() => onSelect(music)}
                after={
                  <ListRowControls
                    isFirst={index === 0}
                    isLast={index === queue.length - 1}
                    onMoveUp={() => onMoveUp(index)}
                    onMoveDown={() => onMoveDown(index)}
                    onRemove={() => onRemove(music.id)}
                    removeLabel="삭제"
                  />
                }
              />
            );
          })}
        </ul>
      )}
    </div>
  );
}
