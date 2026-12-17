'use client';

import { useId, type ComponentProps } from 'react';
import { twMerge } from 'tailwind-merge';

/**
 * 입력칸의 테두리, 글자, 포커스 모양. 검색 입력칸(SearchField)도 쓴다.
 * 글자 크기가 16px보다 작으면 iOS Safari가 포커스할 때 화면을 확대하므로 text-base보다 작게 하지 않는다.
 */
export const FIELD_CLASSNAME = [
  'w-full rounded-xl border-2 border-primary bg-white text-base font-medium text-primary transition-shadow placeholder:text-gray-2',
  'focus:outline-none focus:ring-2 focus:ring-accent-cyan disabled:cursor-not-allowed disabled:opacity-60',
  'aria-invalid:border-error aria-invalid:focus:ring-error/40',
].join(' ');

type CommonProps = {
  value: string;
  onChange: (next: string) => void;
  /** 입력칸 이름. 화면에 보이고 스크린리더도 읽는다 */
  label: string;
  /** 이름을 화면에서 숨긴다(제목 자리의 입력칸처럼 둘레가 무엇을 쓰는 칸인지 이미 보여 줄 때). 스크린리더는 그대로 읽는다 */
  isLabelHidden?: boolean;
  /** 입력칸 아래에 보여 줄 오류(예: getLengthError의 문구). 있으면 테두리가 빨개지고 스크린리더가 함께 읽는다 */
  error?: string;
  /** 입력칸의 글자 크기·굵기와 여백만 준다. 자리는 감싸는 쪽이 정한다 */
  className?: string;
};

type InputProps = CommonProps & Omit<ComponentProps<'input'>, keyof CommonProps | 'type' | 'children'> & { rows?: undefined };
type TextareaProps = CommonProps & Omit<ComponentProps<'textarea'>, keyof CommonProps | 'children'> & { rows: number };

export type TextFieldProps = InputProps | TextareaProps;

/**
 * 글을 쓰는 입력칸. rows를 주면 여러 줄(textarea)이 된다. 이름(label)을 꼭 받고, 오류 문구를 입력칸 아래에 보여 준다.
 * 나머지 속성(placeholder, autoFocus, onKeyDown, ref 등)은 입력칸에 그대로 준다.
 */
export default function TextField(props: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const { value, onChange, label, isLabelHidden = false, error, className, ...rest } = props;

  const fieldProps = {
    id,
    value,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': errorId,
    className: twMerge(FIELD_CLASSNAME, 'px-3 py-2', rest.rows !== undefined && 'resize-none', className),
  };

  return (
    <div className="w-full min-w-0">
      <label htmlFor={id} className={isLabelHidden ? 'sr-only' : 'mb-2 block text-sm font-bold text-gray-1'}>
        {label}
      </label>
      {rest.rows === undefined ? (
        <input type="text" {...rest} {...fieldProps} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <textarea {...rest} {...fieldProps} onChange={(e) => onChange(e.target.value)} />
      )}
      {/* 비어 있어도 그려 둔다. 문구가 생기면 스크린리더가 바로 읽는다(aria-live) */}
      <p id={errorId} aria-live="polite" className="mt-1 text-xs font-bold text-error empty:hidden">
        {error}
      </p>
    </div>
  );
}
