import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';

interface ListRowControlsProps {
  /** 맨 위 행이면 위로 버튼을 끈다 */
  isFirst: boolean;
  /** 맨 아래 행이면 아래로 버튼을 끈다 */
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  /** 주면 빼기 버튼을 그린다 */
  onRemove?: () => void;
  removeLabel?: string;
  /** 자리와 보이기만 정한다(예: 행에 올렸을 때만 보이기) */
  className?: string;
}

const STEP_CLASSNAME = 'rounded p-1 text-gray-1 transition-colors enabled:hover:text-primary disabled:cursor-not-allowed disabled:opacity-30';

/**
 * 곡 목록 행 끝의 작은 조작 버튼(위로, 아래로, 빼기). 재생 목록, 플레이리스트 상세, 글쓰기의 고른 곡에서 쓴다.
 * 위·아래를 행 안에 쌓아야 해서 Button보다 작게 그리되, 손가락으로 누를 수 있게 버튼마다 24px은 둔다.
 */
export default function ListRowControls({
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onRemove,
  removeLabel = '빼기',
  className = '',
}: ListRowControlsProps) {
  return (
    <div className={`flex shrink-0 items-center gap-1 ${className}`}>
      <div className="flex flex-col">
        <button type="button" onClick={onMoveUp} disabled={isFirst} aria-label="위로" title="위로" className={STEP_CLASSNAME}>
          <ChevronUp className="size-4" />
        </button>
        <button type="button" onClick={onMoveDown} disabled={isLast} aria-label="아래로" title="아래로" className={STEP_CLASSNAME}>
          <ChevronDown className="size-4" />
        </button>
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel}
          title={removeLabel}
          className="rounded-full p-1.5 text-gray-2 transition-colors hover:bg-gray-4 hover:text-accent-pink"
        >
          <Trash2 className="size-4" />
        </button>
      )}
    </div>
  );
}
