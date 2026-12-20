'use client';

import { useRef, useState, useEffect } from 'react';
import { X } from 'lucide-react';

import MiniPlayerBar from './MiniPlayerBar';
import NowPlaying from './NowPlaying';
import QueueList from './QueueList';
import { useQueueSync } from '@/hooks/player/useQueueSync';
import { useGuestQueueSession } from '@/hooks/player/useGuestQueueSession';
import { useYouTubeVisiblePlayback } from '@/hooks/player/useYouTubeVisiblePlayback';
import { useCloseOnBackOrEscape } from '@/hooks/useCloseOnBackOrEscape';
import { useVolumePersistence } from '@/hooks/player/useVolumePersistence';
import { useAuthMe } from '@/hooks/useAuthMe';
import Button from '@/ui/Button';
import { PANEL_Z_INDEX } from '@/constants';

export default function RightPanel() {
  const { isAuthenticated, isLoading } = useAuthMe();
  const isServerSyncEnabled = isAuthenticated && !isLoading;
  const isGuestSessionEnabled = !isAuthenticated && !isLoading;

  useQueueSync({ enabled: isServerSyncEnabled });
  useGuestQueueSession(isGuestSessionEnabled);
  useVolumePersistence();

  const [isFullPlayerOpen, setIsFullPlayerOpen] = useState(false);

  const queueSectionRef = useRef<HTMLDivElement>(null);
  const [shouldScrollToQueue, setShouldScrollToQueue] = useState(false);

  // ListPlus 버튼으로 열렸을 때만 QueueList 위치로 스크롤한다
  useEffect(() => {
    if (!isFullPlayerOpen || !shouldScrollToQueue) return;
    queueSectionRef.current?.scrollIntoView({ block: 'start' });
    setShouldScrollToQueue(false);
  }, [isFullPlayerOpen, shouldScrollToQueue]);

  const handleOpenFullPlayer = () => {
    setIsFullPlayerOpen(true);
  };

  const handleOpenQueue = () => {
    setShouldScrollToQueue(true);
    setIsFullPlayerOpen(true);
  };

  // 모바일에서 YouTube 곡은 풀 플레이어가 열려 있을 때만 재생한다 (YouTube 정책: 보이지 않는 플레이어로 재생 금지)
  const { pauseIfHiddenYouTube } = useYouTubeVisiblePlayback({
    isFullPlayerOpen,
    openFullPlayer: handleOpenFullPlayer,
  });

  // 사용자가 직접 닫는 경로(X, ESC, 뒤로가기, 스와이프). 데스크탑 크기로 커져서 닫힐 때는 패널이 보이므로 거치지 않는다.
  const handleCloseFullPlayer = () => {
    setIsFullPlayerOpen(false);
    pauseIfHiddenYouTube();
  };

  // 데스크탑 크기로 커지면 풀 플레이어 닫기(이미 닫혀 있으면 false를 다시 넣어도 다시 그리지 않는다)
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setIsFullPlayerOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useCloseOnBackOrEscape({ isOpen: isFullPlayerOpen, onClose: handleCloseFullPlayer });

  // 스와이프 다운으로 닫기. 스크롤한 재생 목록을 다시 올리려고 손가락을 내리는 것과 구분해, 맨 위에 있을 때 시작한 것만 본다.
  // YouTube 플레이어가 안에 있어 다른 곳으로 옮겨 그리는 시트(MobileBottomSheet)로 바꿀 수 없다(iframe이 다시 로드된다)
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const swipeStartY = useRef<number | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    swipeStartY.current = scrollAreaRef.current?.scrollTop ? null : (e.touches[0]?.clientY ?? null);
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    if (swipeStartY.current === null) return;
    if ((e.touches[0]?.clientY ?? 0) - swipeStartY.current > 80) {
      handleCloseFullPlayer();
    }
  };

  const section = (
    <section
      className={
        isFullPlayerOpen ? 'lg:hidden flex flex-col bg-white fixed inset-0 animate-slide-up' : 'hidden lg:flex flex-col h-full w-full bg-white'
      }
      style={isFullPlayerOpen ? { zIndex: PANEL_Z_INDEX } : undefined}
      onTouchStart={isFullPlayerOpen ? handleTouchStart : undefined}
      onTouchMove={isFullPlayerOpen ? handleTouchMove : undefined}
    >
      {isFullPlayerOpen && (
        <div className="flex items-center justify-between px-4 pt-3 pb-1 flex-shrink-0">
          <div className="flex-1" />
          <div className="w-10 h-1 rounded-full bg-gray-3" />
          <div className="flex-1 flex justify-end">
            <Button variant="ghost" size="icon" onClick={handleCloseFullPlayer} aria-label="닫기">
              <X />
            </Button>
          </div>
        </div>
      )}

      <div ref={scrollAreaRef} className="flex-1 overflow-y-auto min-h-0">
        <NowPlaying />

        <div ref={queueSectionRef}>
          <QueueList />
        </div>
      </div>
    </section>
  );

  return (
    <>
      <MiniPlayerBar onOpenQueue={handleOpenQueue} onOpenFullPlayer={handleOpenFullPlayer} />

      {section}
    </>
  );
}
