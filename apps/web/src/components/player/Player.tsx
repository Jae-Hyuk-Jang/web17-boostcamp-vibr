'use client';

import RightPanel from './RightPanel';
import ResizeHandle from '@/ui/ResizeHandle';
import { useResizable } from '@/hooks/useResizable';
import useIsMobile from '@/hooks/useIsMobile';
import styles from './Player.module.css';

/**
 * 우측 플레이어 패널 래퍼 (클라이언트).
 * app/layout.tsx는 서버 컴포넌트라 state/이벤트를 못 써서 여기로 분리.
 * - 데스크탑(lg≥1024)에서만 너비 드래그 조절 + 왼쪽 가장자리 핸들
 * - 모바일에서는 하단 스트립(w-full)이라 너비 고정, 핸들 미렌더
 */
export default function Player() {
  const isMobile = useIsMobile();
  const { width, isDragging, onPointerDown } = useResizable({
    defaultWidth: 380, // lg:w-95 = 95 * 0.25rem = 380px
    min: 280,
    max: 600,
    direction: 'left',
    storageKey: 'vibr:rightPanelWidth',
  });

  return (
    <aside style={isMobile ? undefined : { width }} className={styles.player}>
      {!isMobile && <ResizeHandle side="left" onPointerDown={onPointerDown} isDragging={isDragging} />}
      <RightPanel />
    </aside>
  );
}
