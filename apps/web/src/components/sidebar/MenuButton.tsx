import { SidebarItemTypeValues } from '@/constants';
import { LucideProps } from 'lucide-react';
import { ForwardRefExoticComponent, RefAttributes, memo, useCallback } from 'react';

interface MenuButtonProps {
  Icon: ForwardRefExoticComponent<Omit<LucideProps, 'ref'> & RefAttributes<SVGSVGElement>>;
  type: SidebarItemTypeValues;
  label: string;
  onClick: (type: SidebarItemTypeValues) => void;
  isActive: boolean;
  shouldShowSpan: boolean;
  children: React.ReactNode;
}

function MenuButton({ type, Icon, label, onClick, isActive, shouldShowSpan, children }: MenuButtonProps) {
  const handleClick = useCallback(() => {
    onClick(type);
  }, [onClick, type]);

  return (
    // 이름은 늘 label이다. 접힌 사이드바에서는 버튼 안의 글자가 알림 수("2")뿐이라 그것이 이름이 됐다
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={handleClick}
      className={`relative w-full flex items-center p-3 rounded-xl transition-all duration-200
                  border-2 ${
                    isActive
                      ? 'bg-white border-primary shadow-[2px_2px_0px_0px_#00214D]'
                      : 'border-transparent hover:bg-gray-4 hover:border-primary/30'
                  }`}
    >
      <Icon className="sidebar-icon" />
      {children}
      {shouldShowSpan && <span className="ml-4 text-sm md:text-base font-bold whitespace-nowrap overflow-hidden">{label}</span>}
    </button>
  );
}

export default memo(MenuButton);
