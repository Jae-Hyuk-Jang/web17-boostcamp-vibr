import type { LucideIcon } from 'lucide-react';
import Button from './Button';
import styles from './StateMessage.module.css';

interface StateMessageProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  /** 주면 다시 시도 버튼을 그린다. 조회가 실패했을 때 쓴다 */
  onRetry?: () => void;
  /** sm: 드롭다운 안, md: 목록·모달·드로어 안, lg: 페이지 전체 */
  size?: 'sm' | 'md' | 'lg';
}

/** 보여 줄 내용이 없을 때의 안내(비어 있음, 조회 실패, 로그인 필요, 검색 전). 받는 동안에는 LoadingSpinner를 쓴다 */
export default function StateMessage({ title, description, icon: Icon, onRetry, size = 'md' }: StateMessageProps) {
  return (
    <div data-size={size} className={styles.message}>
      {Icon && <Icon className={styles.icon} />}
      <p className={styles.title}>{title}</p>
      {description && <p className={styles.description}>{description}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" className={styles.retry} onClick={onRetry}>
          다시 시도
        </Button>
      )}
    </div>
  );
}
