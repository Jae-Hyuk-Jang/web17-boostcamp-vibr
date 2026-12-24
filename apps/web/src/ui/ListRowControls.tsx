import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import styles from './ListRowControls.module.css';

interface ListRowControlsProps {
  /** 이 행의 순번. 맨 위 행은 위로, 맨 아래 행은 아래로 버튼을 끈다 */
  index: number;
  /** 목록의 행 수 */
  count: number;
  onMove: (from: number, to: number) => void;
  /** 주면 빼기 버튼을 그린다 */
  onRemove?: () => void;
  removeLabel?: string;
}

/**
 * 곡 목록 행 끝의 작은 조작 버튼(위로, 아래로, 빼기). 재생 목록, 플레이리스트 상세, 글쓰기의 고른 곡에서 쓴다.
 * 위·아래를 행 안에 쌓아야 해서 Button보다 작게 그리되, 손가락으로 누를 수 있게 버튼마다 24px은 둔다.
 */
export default function ListRowControls({ index, count, onMove, onRemove, removeLabel = '빼기' }: ListRowControlsProps) {
  return (
    <div className={styles.controls}>
      <div className={styles.steps}>
        <button type="button" onClick={() => onMove(index, index - 1)} disabled={index === 0} aria-label="위로" title="위로" className={styles.step}>
          <ChevronUp />
        </button>
        <button
          type="button"
          onClick={() => onMove(index, index + 1)}
          disabled={index === count - 1}
          aria-label="아래로"
          title="아래로"
          className={styles.step}
        >
          <ChevronDown />
        </button>
      </div>
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={removeLabel} title={removeLabel} className={styles.remove}>
          <Trash2 />
        </button>
      )}
    </div>
  );
}
