import type { ComponentProps, ReactNode } from 'react';
import Link from 'next/link';
import { GripVertical } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import TickerText from './TickerText';

interface ListRowProps extends Omit<ComponentProps<'li'>, 'title' | 'onClick'> {
  /** 왼쪽 그림(앨범 표지, 프로필 사진) */
  media: ReactNode;
  title: string;
  subtitle?: string;
  /** 주면 그림과 글자 영역이 이 주소로 가는 링크가 된다(사용자 목록). 새 탭으로도 열 수 있다 */
  href?: string;
  /** 주면 그림과 글자 영역이 버튼이 된다. href와 함께 주면 이 앱 안에서 이동할 때 부른다(예: 모달 닫기) */
  onClick?: () => void;
  /** 누르면 무엇을 하는지(예: 재생). 마우스를 올리면 보이고 스크린리더도 읽는다 */
  actionTitle?: string;
  /** 그림 앞에 두는 것(체크박스, 순번). 버튼 영역 밖이다. 끌어서 옮기는 행(draggable)이면 손잡이를 그 앞에 그린다 */
  before?: ReactNode;
  /** 행 끝에 두는 것(버튼들). 버튼 영역 밖이라 눌러도 onClick이 불리지 않는다 */
  after?: ReactNode;
  /** 목록에서 지금 고른 것(재생 중인 곡) */
  isActive?: boolean;
}

/**
 * 목록의 한 줄: 그림, 제목, 부제목과 앞뒤의 조작 버튼. 곡 목록과 사용자 목록이 함께 쓴다. ul 안에 둔다.
 * 나머지 속성(draggable, onDrop 등)은 li에 그대로 준다.
 */
export default function ListRow({
  media,
  title,
  subtitle,
  href,
  onClick,
  actionTitle,
  before,
  after,
  isActive = false,
  className,
  ...rest
}: ListRowProps) {
  const isDraggable = rest.draggable === true || rest.draggable === 'true';
  const content = (
    <>
      {media}
      <div className="min-w-0 flex-1">
        <TickerText text={title} className={`text-sm font-bold ${isActive ? 'text-accent-pink' : 'text-primary'}`} />
        {subtitle && <TickerText text={subtitle} className="text-xs text-gray-1" />}
      </div>
    </>
  );
  const contentClassName = 'flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left';

  const renderContent = () => {
    if (href) {
      // 새 탭으로 열 때(Ctrl·가운데 클릭)는 onNavigate가 불리지 않아, 지금 화면의 모달이 닫히지 않는다
      return (
        <Link href={href} onNavigate={onClick} title={actionTitle} className={contentClassName}>
          {content}
        </Link>
      );
    }
    if (onClick) {
      return (
        <button type="button" onClick={onClick} title={actionTitle} className={contentClassName}>
          {content}
        </button>
      );
    }
    return <div className={contentClassName}>{content}</div>;
  };

  return (
    <li
      aria-current={isActive || undefined}
      className={twMerge(
        'group flex items-center rounded-xl border-2 border-transparent transition-colors hover:bg-gray-4',
        isActive && 'border-primary bg-white',
        className,
      )}
      {...rest}
    >
      {(isDraggable || before) && (
        <div className="flex shrink-0 items-center gap-2 pl-2">
          {isDraggable && <GripVertical aria-hidden className="size-4 cursor-grab text-gray-2 active:cursor-grabbing" />}
          {before}
        </div>
      )}
      {renderContent()}
      {after && <div className="flex shrink-0 items-center gap-2 pr-2">{after}</div>}
    </li>
  );
}
