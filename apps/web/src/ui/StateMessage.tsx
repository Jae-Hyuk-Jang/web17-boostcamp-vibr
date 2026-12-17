import type { LucideIcon } from 'lucide-react';
import Button from './Button';

const SIZE_CLASSNAME = {
  /** 드롭다운 안 */
  sm: { box: 'p-4', title: 'text-sm' },
  /** 목록, 모달, 드로어 안 */
  md: { box: 'px-4 py-10', title: 'text-sm' },
  /** 페이지 전체 */
  lg: { box: 'px-4 py-16', title: 'text-base text-primary' },
} as const;

interface StateMessageProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  /** 주면 다시 시도 버튼을 그린다. 조회가 실패했을 때 쓴다 */
  onRetry?: () => void;
  size?: keyof typeof SIZE_CLASSNAME;
}

/** 보여 줄 내용이 없을 때의 안내(비어 있음, 조회 실패, 로그인 필요, 검색 전). 받는 동안에는 LoadingSpinner를 쓴다 */
export default function StateMessage({ title, description, icon: Icon, onRetry, size = 'md' }: StateMessageProps) {
  const className = SIZE_CLASSNAME[size];

  return (
    <div className={`flex min-h-full w-full flex-col items-center justify-center text-center text-gray-1 ${className.box}`}>
      {Icon && <Icon className="mb-3 size-10 text-gray-2" />}
      <p className={`font-bold ${className.title}`}>{title}</p>
      {description && <p className="mt-1 text-sm">{description}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
          다시 시도
        </Button>
      )}
    </div>
  );
}
