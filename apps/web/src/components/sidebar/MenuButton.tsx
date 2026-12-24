import { SidebarItemTypeValues } from '@/constants';
import { LucideProps } from 'lucide-react';
import { ForwardRefExoticComponent, RefAttributes } from 'react';
import styles from './MenuButton.module.css';

interface MenuButtonProps {
  Icon: ForwardRefExoticComponent<Omit<LucideProps, 'ref'> & RefAttributes<SVGSVGElement>>;
  type: SidebarItemTypeValues;
  label: string;
  onClick: (type: SidebarItemTypeValues) => void;
  isActive: boolean;
  shouldShowSpan: boolean;
  children: React.ReactNode;
}

export default function MenuButton({ type, Icon, label, onClick, isActive, shouldShowSpan, children }: MenuButtonProps) {
  const handleClick = () => {
    onClick(type);
  };

  return (
    // 이름은 늘 label이다. 접힌 사이드바에서는 버튼 안의 글자가 알림 수("2")뿐이라 그것이 이름이 됐다
    <button type="button" aria-label={label} title={label} onClick={handleClick} className={styles.menuButton} data-active={isActive}>
      <Icon className={styles.icon} />
      {children}
      {shouldShowSpan && <span className={styles.label}>{label}</span>}
    </button>
  );
}
