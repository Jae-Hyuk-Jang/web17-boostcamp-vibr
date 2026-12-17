'use client';

import { useCallback, useEffect, useRef, useState, type FocusEvent, type MouseEvent as ReactMouseEvent } from 'react';
import { MoreHorizontal, type LucideIcon } from 'lucide-react';
import { useOutsideMouseDown } from '@/hooks/useOutsideMouseDown';
import Button from './Button';

export interface MenuItem {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  /** 지우기처럼 되돌리기 어려운 동작 */
  isDanger?: boolean;
}

interface MenuProps {
  /** 더보기 버튼의 이름 */
  label: string;
  items: MenuItem[];
}

/**
 * 더보기 버튼과 메뉴. 바깥을 누르거나, Escape를 누르거나, Tab으로 벗어나면 닫힌다.
 * 열려 있는 동안 버튼의 aria-expanded가 true다. 메뉴가 다음 항목에 가려지는 목록은 이것을 보고 항목을 올린다(has-[[aria-expanded=true]]:z-10).
 * 눌러서 무언가를 여는 카드 안에 두어도 되게, 메뉴를 누른 클릭은 바깥으로 올려 보내지 않는다.
 */
export default function Menu({ label, items }: MenuProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [placement, setPlacement] = useState<'above' | 'below' | null>(null);
  const isOpen = placement !== null;

  const close = useCallback(() => setPlacement(null), []);
  useOutsideMouseDown(areaRef, isOpen, close);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // 모달 안에서 열었으면 메뉴만 닫고 모달은 둔다(모달의 Escape는 window에서 듣는다)
      e.stopPropagation();
      close();
      // 키보드로 이어서 움직일 수 있게 한다
      buttonRef.current?.focus();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, close]);

  const handleToggle = (e: ReactMouseEvent<HTMLButtonElement>) => {
    if (isOpen) {
      close();
      return;
    }
    // 버튼이 화면 아래쪽 절반에 있으면 위로 열어 화면 밖으로 나가지 않게 한다
    setPlacement(e.currentTarget.getBoundingClientRect().bottom > window.innerHeight / 2 ? 'above' : 'below');
  };

  // 포커스가 갈 곳이 있을 때만 닫는다. Safari는 버튼을 눌러도 포커스를 옮기지 않아, 항목을 누르는 순간 갈 곳 없이 포커스가 빠진다
  const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close();
  };

  return (
    <div ref={areaRef} className="relative shrink-0" onClick={(e) => e.stopPropagation()} onBlur={handleBlur}>
      <Button ref={buttonRef} variant="ghost" size="icon" onClick={handleToggle} aria-label={label} aria-expanded={isOpen} title={label}>
        <MoreHorizontal />
      </Button>
      {isOpen && (
        <div
          className={`absolute right-0 z-30 w-36 overflow-hidden rounded-lg border-2 border-primary bg-white px-1 py-2 shadow-[4px_4px_0px_0px_var(--color-primary)] animate-fade-in ${
            placement === 'above' ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          {items.map(({ label: itemLabel, icon: Icon, onSelect, isDanger }) => (
            <button
              key={itemLabel}
              type="button"
              onClick={() => {
                close();
                // 누른 항목은 곧 사라진다. 이어서 뜨는 모달이 닫힐 때 포커스가 돌아올 곳을 남긴다
                buttonRef.current?.focus();
                onSelect();
              }}
              className={`flex w-full items-center gap-2 px-3 py-2 text-sm font-bold ${
                isDanger ? 'text-accent-pink hover:bg-accent-pink/10' : 'text-primary hover:bg-gray-4'
              }`}
            >
              <Icon className="size-4" />
              {itemLabel}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
