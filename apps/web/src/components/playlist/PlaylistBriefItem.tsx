'use client';

import { Library } from 'lucide-react';
import type { PlaylistBriefResDto } from '@repo/dto';
import PlaylistCover from './PlaylistCover';

type Props = {
  brief: PlaylistBriefResDto;
  onSelect: (playlistId: string) => void;
  isDisabled?: boolean;
  /** 이 플레이리스트를 고른 뒤 기다리는 동안 "선택" 대신 보여 줄 문구 */
  busyLabel?: string;
};

/** 담을 플레이리스트를 고르는 목록의 한 줄(보관함에 저장, 글쓰기의 내 플레이리스트 추천) */
export default function PlaylistBriefItem({ brief, onSelect, isDisabled = false, busyLabel }: Props) {
  return (
    <button
      type="button"
      onClick={() => onSelect(brief.id)}
      disabled={isDisabled || busyLabel !== undefined}
      className="group flex w-full items-center gap-4 rounded-xl px-3 py-2 text-left transition-colors hover:bg-gray-4 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <div className="relative size-10 shrink-0">
        <div className="absolute inset-0 rotate-6 bg-primary/20" />
        <PlaylistCover title={brief.title} coverImageUrls={brief.coverImageUrls} sizes="40px" className="absolute inset-0" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-primary">{brief.title}</p>
        <p className="mt-0.5 flex items-center text-xs text-gray-1">
          <Library className="mr-1 size-3" />
          {brief.tracksCount}곡
        </p>
      </div>

      <span className="rounded border border-gray-3 px-2 py-1 text-xs font-bold text-gray-1 transition-colors group-hover:border-primary group-hover:text-primary">
        {busyLabel ?? '선택'}
      </span>
    </button>
  );
}
