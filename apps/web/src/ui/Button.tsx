import type { ComponentProps, ReactNode } from 'react';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon-sm' | 'icon' | 'icon-lg';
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
 * variant와 size가 정하고(Button.module.css가 data-variant·data-size를 보고 그린다),
 * className에는 자리와 크기에 관한 것(flex-1, w-full, 바깥 여백, 위치, 보이고 숨기기)만 준다.
 * 화면마다 모양을 덮어쓰면 다시 제각각이 된다.
 *
 * - variant: primary(주요 동작), secondary(보조 동작), danger(지우기처럼 되돌리기 어려운 동작),
 *   ghost(테두리 없는 도구 버튼), link(글자 링크)
 * - size: sm·md·lg는 글자가 있는 버튼, icon-sm·icon·icon-lg는 아이콘만 있는 버튼(aria-label 필수).
 *   아이콘 버튼은 aria-label을 마우스를 올렸을 때의 안내(title)로도 보여 준다. 다른 안내가 필요할 때만 title을 준다
 * - className이 같은 속성을 겨냥하면 className이 이긴다(예: 숨겼다가 보일 때의 display). 버튼의 스타일이 Tailwind보다 낮은 층에 있다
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
  const spinner = <span aria-hidden className={styles.spinner} />;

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
        <span className={styles.loadingContent}>{children}</span>
        <span className={styles.spinnerSlot}>{spinner}</span>
      </>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      title={title ?? (isIconOnly ? rest['aria-label'] : undefined)}
      data-variant={variant}
      data-size={size}
      className={className ? `${styles.button} ${className}` : styles.button}
      {...rest}
    >
      {content}
    </button>
  );
}
