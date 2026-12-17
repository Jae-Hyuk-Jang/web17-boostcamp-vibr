'use client';

import { useState, type KeyboardEvent } from 'react';
import { Check, X } from 'lucide-react';

import { MAX_PLAYLIST_TITLE_LENGTH } from '@/constants';
import { useRenamePlaylist } from '@/queries/playlist';
import Button from '@/ui/Button';

interface PlaylistTitleFormProps {
  playlistId: string;
  /** 고치기 시작할 때의 제목 */
  title: string;
  /** 저장했거나 취소했을 때 부른다. 이때 폼을 치운다 */
  onClose: () => void;
  /** 저장·취소 버튼을 둘지. 두지 않으면(좁은 목록 카드) 입력칸을 벗어날 때 저장한다 */
  hasButtons?: boolean;
  /** 입력칸의 글자 크기 */
  className?: string;
}

/** 플레이리스트 제목을 고치는 입력칸. 고치기 시작할 때 그린다. Enter는 저장, Escape는 취소다 */
export default function PlaylistTitleForm({ playlistId, title, onClose, hasButtons = false, className = '' }: PlaylistTitleFormProps) {
  const renamePlaylist = useRenamePlaylist(playlistId);
  const [draft, setDraft] = useState(title);
  const nextTitle = draft.trim();
  const isTooLong = nextTitle.length > MAX_PLAYLIST_TITLE_LENGTH;

  const handleSave = () => {
    if (isTooLong) return;
    if (!nextTitle || nextTitle === title) {
      onClose();
      return;
    }
    // 이름은 성공한 뒤에만 바뀌고, 실패하면 폼을 그대로 둬 다시 저장할 수 있다(실패 알림은 공용 오류 처리가 띄운다).
    // 저장 중에 Enter를 다시 누르거나 입력칸을 벗어나면 훅이 무시한다
    renamePlaylist(nextTitle, { onSuccess: onClose });
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') handleSave();
    if (e.key !== 'Escape') return;
    // 편집만 취소하고, 폼이 들어 있는 모달까지 닫지 않는다
    e.stopPropagation();
    onClose();
  };

  return (
    <div className="flex w-full items-center gap-2">
      <div className="min-w-0 flex-1">
        <input
          autoFocus
          aria-label="플레이리스트 제목"
          className={`w-full rounded-md border-2 border-primary px-2 py-1 font-black text-primary focus:outline-none ${className}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={hasButtons ? undefined : handleSave}
          onKeyDown={handleKeyDown}
        />
        {isTooLong && <span className="my-2 text-xs text-error">제목은 최대 {MAX_PLAYLIST_TITLE_LENGTH}자까지 허용합니다.</span>}
      </div>

      {hasButtons && (
        <>
          <Button variant="ghost" size="icon-sm" onClick={handleSave} aria-label="저장">
            <Check />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="취소">
            <X />
          </Button>
        </>
      )}
    </div>
  );
}
