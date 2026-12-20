'use client';

import { useState, type KeyboardEvent } from 'react';
import { Check, X } from 'lucide-react';

import { MAX_PLAYLIST_TITLE_LENGTH } from '@/constants';
import { useRenamePlaylist } from '@/services/cache/playlist';
import Button from '@/ui/Button';
import TextField from '@/ui/TextField';
import { getLengthError } from '@/utils/textLength';
import styles from './PlaylistTitleForm.module.css';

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
export default function PlaylistTitleForm({ playlistId, title, onClose, hasButtons = false, className }: PlaylistTitleFormProps) {
  const { renamePlaylist, isPending } = useRenamePlaylist(playlistId);
  const [draft, setDraft] = useState(title);
  const nextTitle = draft.trim();
  const error = getLengthError(nextTitle, { max: MAX_PLAYLIST_TITLE_LENGTH });

  const handleSave = () => {
    if (error) return;
    if (!nextTitle || nextTitle === title) {
      onClose();
      return;
    }
    // 이름은 성공한 뒤에만 바뀌고, 실패하면 폼을 그대로 둬 다시 저장할 수 있다(실패 알림은 공용 오류 처리가 띄운다).
    // 저장 중에 Enter를 다시 누르거나 입력칸을 벗어나면 훅이 무시한다
    renamePlaylist(nextTitle, { onSuccess: onClose });
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    // 한글을 조합하는 중에 누른 Enter·Escape는 조합을 끝내는 키다
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter') handleSave();
    if (e.key !== 'Escape') return;
    // 편집만 취소하고, 폼이 들어 있는 모달까지 닫지 않는다
    e.stopPropagation();
    onClose();
  };

  return (
    <div className={styles.form}>
      <div className={styles.field}>
        <TextField
          label="플레이리스트 제목"
          isLabelHidden
          autoFocus
          value={draft}
          onChange={setDraft}
          onBlur={hasButtons ? undefined : handleSave}
          onKeyDown={handleKeyDown}
          error={error}
          className={className ? `${styles.input} ${className}` : styles.input}
        />
      </div>

      {hasButtons && (
        <>
          <Button variant="ghost" size="icon-sm" onClick={handleSave} isLoading={isPending} aria-label="저장">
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
