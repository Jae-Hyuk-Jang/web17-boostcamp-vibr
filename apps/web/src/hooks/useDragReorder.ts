'use client';

import { useState, type DragEvent } from 'react';

/**
 * 목록의 행을 끌어서 순서를 바꾼다. 돌려준 함수에 순번을 넣으면 그 행(li)에 펼칠 속성을 준다.
 * 다른 자리에 놓으면 onMove(끌기 시작한 자리, 놓은 자리)를 부른다. 이 목록에서 끌기 시작한 것만 받는다.
 */
export function useDragReorder(onMove: (from: number, to: number) => void) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setOverIndex(null);
  };

  return (index: number) => ({
    draggable: true,
    // 끌어 놓을 자리. ListRow가 테두리와 배경으로 보여 준다
    'data-drop-target': overIndex === index || undefined,
    onDragStart: (event: DragEvent) => {
      setDraggedIndex(index);
      event.dataTransfer.effectAllowed = 'move';
      // 값은 쓰지 않는다. 넣지 않으면 끌기가 시작되지 않는 브라우저가 있다
      event.dataTransfer.setData('text/plain', String(index));
    },
    onDragOver: (event: DragEvent) => {
      if (draggedIndex === null) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      setOverIndex(index);
    },
    onDrop: (event: DragEvent) => {
      if (draggedIndex === null) return;
      event.preventDefault();
      if (draggedIndex !== index) onMove(draggedIndex, index);
      handleDragEnd();
    },
    onDragEnd: handleDragEnd,
  });
}
