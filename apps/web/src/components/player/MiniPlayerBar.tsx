'use client';

import Image from 'next/image';
import { Box, Pause, Play, Plus, SkipBack, SkipForward, ListPlus } from 'lucide-react';
import { useModalStore, MODAL_TYPES } from '@/stores/useModalStore';
import { useMusicActions, usePlayerNavigation } from '@/hooks';
import { enqueueLog } from '@/utils';
import { makeArchiveAddMusicLog, makePostAddMusicLog } from '@/utils/logEvents';
import { useAuthMe } from '@/hooks/auth/client';

import TickerText from '@/components/ui/TickerText';
import Button from '@/components/ui/Button';

interface MiniPlayerBarProps {
  onOpenQueue: () => void;
  onOpenFullPlayer: () => void;
}

export default function MiniPlayerBar({ onOpenQueue, onOpenFullPlayer }: MiniPlayerBarProps) {
  const { currentMusic, isPlaying, isPrevAvailable, isNextAvailable, onTogglePlay, onPrev, onNext } = usePlayerNavigation();

  const isPlayable = Boolean(currentMusic);

  /**
   * NOTE:
   * - 사용자의 로그인 유무를 체크한다.
   * - 사용자가 보관함 추가와 컨텐츠 생성 버튼을 누를 때 로그인 유무로 지원한다.
   * - 보관함을 누르면 로그인한 사용자 Id로 보관함 리스트 모달을 불러온다.
   */
  const { isAuthenticated } = useAuthMe();
  const openModal = useModalStore((s) => s.openModal);

  /** 보관함 추가와 컨텐츠 생성을 위한 함수  */
  const { openWriteModalWithMusic, addMusicToArchive } = useMusicActions();

  const handleTogglePlayClick = () => {
    if (!isPlayable) {
      return;
    }
    onTogglePlay();
  };

  const handlePrevClick = () => {
    if (!isPrevAvailable) {
      return;
    }
    onPrev();
  };

  const handleNextClick = () => {
    if (!isNextAvailable) {
      return;
    }
    onNext();
  };

  const handleOpenQueueClick = () => {
    onOpenQueue();
  };

  const handlePostClick = async () => {
    if (!isAuthenticated) {
      openModal(MODAL_TYPES.LOGIN);
      return;
    }
    if (!currentMusic) return;

    enqueueLog(makePostAddMusicLog({ musicIds: [currentMusic.id] }));

    // DB upsert 포함(내부 ensureMusicInDb)
    await openWriteModalWithMusic(currentMusic);
  };

  const handleSaveClick = async () => {
    if (!isAuthenticated) {
      openModal(MODAL_TYPES.LOGIN);
      return;
    }
    if (!currentMusic) return;

    enqueueLog(makeArchiveAddMusicLog({ musicIds: [currentMusic.id] }));
    // DB upsert 포함(내부 ensureMusicInDb)
    await addMusicToArchive(currentMusic);
  };

  const queueTitle = '재생목록 보기';

  return (
    <section className="relative z-20 flex lg:hidden h-full items-center gap-3 px-4 bg-white">
      <button type="button" onClick={onOpenFullPlayer} className="flex items-center gap-3 min-w-0 flex-1">
        <div className="relative w-10 h-10 overflow-hidden bg-gray-4 shrink-0">
          {currentMusic ? <Image src={currentMusic.albumCoverUrl} alt={currentMusic.title} fill sizes="40px" className="object-cover" /> : null}
        </div>

        <div className="min-w-0 flex-1 text-left">
          {currentMusic ? (
            <>
              <TickerText text={currentMusic.title} className="text-sm font-black text-primary" />
              <TickerText text={currentMusic.artistName} className="text-xs font-bold text-gray-1" />
            </>
          ) : (
            <>
              <p className="text-sm font-black text-primary">재생 중인 음악 없음</p>
              <p className="text-xs font-bold text-gray-1"> </p>
            </>
          )}
        </div>
      </button>

      <div className="flex items-center gap-1 shrink-0">
        <Button
          variant="ghost"
          size="icon"
          onClick={handlePrevClick}
          disabled={!isPrevAvailable}
          aria-label={isPrevAvailable ? '이전 곡' : '이전 곡 없음'}
          title={isPrevAvailable ? '이전 곡' : '이전 곡 없음'}
        >
          <SkipBack />
        </Button>

        <Button
          size="icon"
          onClick={handleTogglePlayClick}
          disabled={!isPlayable}
          aria-label={!isPlayable ? '재생할 음악이 없습니다' : isPlaying ? '일시정지' : '재생'}
          title={!isPlayable ? '재생할 음악이 없습니다' : isPlaying ? '일시정지' : '재생'}
        >
          {isPlaying ? <Pause /> : <Play className="ml-0.5" />}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={handleNextClick}
          disabled={!isNextAvailable}
          aria-label={isNextAvailable ? '다음 곡' : '다음 곡 없음'}
          title={isNextAvailable ? '다음 곡' : '다음 곡 없음'}
        >
          <SkipForward />
        </Button>

        {/* 재생목록 열기/닫기 */}
        <Button
          variant="ghost"
          size="icon"
          className="hidden 2xs:inline-flex"
          onClick={handleOpenQueueClick}
          aria-label={queueTitle}
          title={queueTitle}
        >
          <ListPlus />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="hidden sm:inline-flex"
          onClick={handleSaveClick}
          aria-label="보관함에 추가"
          title="보관함에 추가"
        >
          <Box />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="hidden sm:inline-flex"
          onClick={handlePostClick}
          aria-label="추천 글 작성"
          title="추천 글 작성"
        >
          <Plus />
        </Button>
      </div>
    </section>
  );
}
