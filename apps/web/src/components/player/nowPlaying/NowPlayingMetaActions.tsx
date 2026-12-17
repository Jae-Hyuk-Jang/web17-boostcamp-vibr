'use client';

import type { MusicResponseDto as Music } from '@repo/dto';
import React, { memo } from 'react';
import { Box, Plus } from 'lucide-react';
import TickerText from '@/components/ui/TickerText';
import Button from '@/components/ui/Button';

type Props = {
  currentMusic: Music | null;
  playError: string | null;

  onPost: () => void;
  onSave: () => void;
};

function NowPlayingMetaActionsBase({ currentMusic, playError, onPost, onSave }: Props) {
  const isEnabled = Boolean(currentMusic);

  return (
    <>
      <div className="text-center mb-2">
        {currentMusic ? (
          <>
            <TickerText text={currentMusic.title} className="text-lg font-black text-primary" />
            <TickerText text={currentMusic.artistName} className="text-xs font-bold text-gray-1" />
          </>
        ) : (
          <>
            <p className="font-bold text-gray-1">재생 중인 음악이 없습니다.</p>
            <p className="text-sm text-gray-2 mt-1">피드/검색에서 음악을 선택해보세요.</p>
          </>
        )}
      </div>

      {isEnabled && playError ? (
        <div className="mb-3 rounded-xl border-2 border-secondary bg-secondary/10 px-3 py-2 text-sm font-bold text-secondary">{playError}</div>
      ) : null}

      {isEnabled && (
        <div className="flex items-center justify-center gap-2 mb-3">
          <Button variant="secondary" size="sm" onClick={onSave} title="보관함에 추가">
            <Box />
            저장
          </Button>

          <Button size="sm" onClick={onPost} title="추천 글 작성">
            <Plus />
            추천
          </Button>
        </div>
      )}
    </>
  );
}

export default memo(NowPlayingMetaActionsBase);
