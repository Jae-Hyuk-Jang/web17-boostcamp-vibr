'use client';

import { Library } from 'lucide-react';
import type { PlaylistBriefResDto } from '@repo/dto';
import PlaylistCover from './PlaylistCover';
import styles from './PlaylistBriefItem.module.css';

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
    <button type="button" onClick={() => onSelect(brief.id)} disabled={isDisabled || busyLabel !== undefined} className={styles.item}>
      <div className={styles.coverArea}>
        <div className={styles.coverBack} />
        <PlaylistCover title={brief.title} coverImageUrls={brief.coverImageUrls} sizes="40px" />
      </div>

      <div className={styles.text}>
        <p className={styles.title}>{brief.title}</p>
        <p className={styles.count}>
          <Library className={styles.countIcon} />
          {brief.tracksCount}곡
        </p>
      </div>

      <span className={styles.select}>{busyLabel ?? '선택'}</span>
    </button>
  );
}
