import type { ComponentProps, ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';

const BASE_CLASSNAME = [
  'relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-bold transition-all',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  'enabled:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50',
  '[&_svg]:pointer-events-none [&_svg]:shrink-0',
].join(' ');

const VARIANT_CLASSNAME = {
  // 테두리가 있는 버튼은 올려 두면 청록 그림자가 생긴다(앱 전체의 버튼 반응)
  primary: 'border-2 border-primary bg-primary text-white enabled:hover:shadow-[2px_2px_0_0_var(--color-accent-cyan)]',
  secondary: 'border-2 border-primary bg-white text-primary enabled:hover:shadow-[2px_2px_0_0_var(--color-accent-cyan)]',
  danger: 'border-2 border-primary bg-accent-pink text-white enabled:hover:shadow-[2px_2px_0_0_var(--color-accent-cyan)]',
  ghost: 'border-2 border-transparent text-primary enabled:hover:bg-gray-4',
  link: 'text-primary underline underline-offset-4 enabled:hover:text-accent-pink',
} as const;

// 아이콘 크기도 버튼 크기가 정한다. 아이콘에 size-* 클래스를 직접 주면 그 크기를 쓴다
const SIZE_CLASSNAME = {
  sm: 'h-8 px-3 text-xs [&_svg:not([class*=size-])]:size-4',
  md: 'h-10 px-5 text-sm [&_svg:not([class*=size-])]:size-4',
  lg: 'h-12 px-6 text-base [&_svg:not([class*=size-])]:size-5',
  'icon-sm': 'size-8 [&_svg:not([class*=size-])]:size-4',
  icon: 'size-10 [&_svg:not([class*=size-])]:size-5',
  'icon-lg': 'size-12 [&_svg:not([class*=size-])]:size-6',
} as const;

// 글자 링크는 높이와 안쪽 여백 없이 글자 크기만 따른다
const LINK_SIZE_CLASSNAME: Record<ButtonSize, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
  'icon-sm': '',
  icon: '',
  'icon-lg': '',
};

export type ButtonVariant = keyof typeof VARIANT_CLASSNAME;
export type ButtonSize = keyof typeof SIZE_CLASSNAME;
type IconSize = Extract<ButtonSize, `icon${string}`>;

type CommonProps = Omit<ComponentProps<'button'>, 'aria-label'> & {
  variant?: ButtonVariant;
  /** 요청 중: 누를 수 없게 하고 스피너를 보여 준다(aria-busy). 글자는 자리만 남겨 버튼 너비가 바뀌지 않는다 */
  isLoading?: boolean;
  /** 요청 중에 글자 대신 보여 줄 문구. 주면 스피너 옆에 보여 준다 */
  loadingText?: ReactNode;
};

export type ButtonProps =
  | (CommonProps & { size?: Exclude<ButtonSize, IconSize>; 'aria-label'?: string })
  // 아이콘만 있는 버튼은 화면에 글자가 없어, 스크린리더가 읽을 이름(aria-label)을 꼭 받는다
  | (CommonProps & { size: IconSize; 'aria-label': string });

/**
 * 앱의 버튼. 모양(색, 테두리, 모서리, 높이, 여백, 글자 크기, 아이콘 크기, 올렸을 때와 눌렀을 때의 반응)은
 * variant와 size가 정하고, className에는 자리와 크기에 관한 것(flex-1, w-full, 바깥 여백, 위치, 보이고 숨기기)만 준다.
 * 화면마다 모양을 덮어쓰면 다시 제각각이 된다.
 *
 * - variant: primary(주요 동작), secondary(보조 동작), danger(지우기처럼 되돌리기 어려운 동작),
 *   ghost(테두리 없는 도구 버튼), link(글자 링크)
 * - size: sm·md·lg는 글자가 있는 버튼, icon-sm·icon·icon-lg는 아이콘만 있는 버튼(aria-label 필수).
 *   아이콘 버튼은 aria-label을 마우스를 올렸을 때의 안내(title)로도 보여 준다. 다른 안내가 필요할 때만 title을 준다
 * - className은 twMerge로 합쳐, 같은 속성을 겨냥하면 className이 이긴다(예: 숨겼다가 보일 때의 display)
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  isLoading = false,
  loadingText,
  disabled,
  className,
  children,
  title,
  ...rest
}: ButtonProps) {
  const isIconOnly = size === 'icon-sm' || size === 'icon' || size === 'icon-lg';
  const sizeClassName = variant === 'link' ? LINK_SIZE_CLASSNAME[size] : SIZE_CLASSNAME[size];
  const spinner = <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />;

  let content = children;
  if (isLoading && loadingText) {
    content = (
      <>
        {spinner}
        {loadingText}
      </>
    );
  } else if (isLoading) {
    content = (
      <>
        <span className="inline-flex items-center gap-2 opacity-0">{children}</span>
        <span className="absolute inset-0 flex items-center justify-center">{spinner}</span>
      </>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      title={title ?? (isIconOnly ? rest['aria-label'] : undefined)}
      className={twMerge(BASE_CLASSNAME, VARIANT_CLASSNAME[variant], sizeClassName, className)}
      {...rest}
    >
      {content}
    </button>
  );
}
