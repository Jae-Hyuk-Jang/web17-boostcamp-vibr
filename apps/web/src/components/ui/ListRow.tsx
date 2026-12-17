import type { ComponentProps, ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';
import TickerText from './TickerText';

interface ListRowProps extends Omit<ComponentProps<'li'>, 'title' | 'onClick'> {
  /** 왼쪽 그림(앨범 표지, 프로필 사진) */
  media: ReactNode;
  title: string;
  subtitle?: string;
  /** 주면 그림과 글자 영역이 버튼이 된다 */
  onClick?: () => void;
  /** 누르면 무엇을 하는지(예: 재생). 마우스를 올리면 보이고 스크린리더도 읽는다 */
  actionTitle?: string;
  /** 그림 앞에 두는 것(순서를 끄는 손잡이, 체크박스, 순번). 버튼 영역 밖이다 */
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
export default function ListRow({ media, title, subtitle, onClick, actionTitle, before, after, isActive = false, className, ...rest }: ListRowProps) {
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
      {before && <div className="flex shrink-0 items-center gap-2 pl-2">{before}</div>}
      {onClick ? (
        <button type="button" onClick={onClick} title={actionTitle} className={contentClassName}>
          {content}
        </button>
      ) : (
        <div className={contentClassName}>{content}</div>
      )}
      {after && <div className="flex shrink-0 items-center gap-2 pr-2">{after}</div>}
    </li>
  );
}
