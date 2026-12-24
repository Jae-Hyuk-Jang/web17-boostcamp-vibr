'use client';

import { useId, type ComponentProps } from 'react';
import styles from './TextField.module.css';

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
    className: [styles.field, styles.input, className].filter(Boolean).join(' '),
  };

  return (
    <div className={styles.root}>
      <label htmlFor={id} className={isLabelHidden ? styles.hiddenLabel : styles.label}>
        {label}
      </label>
      {rest.rows === undefined ? (
        <input type="text" {...rest} {...fieldProps} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <textarea {...rest} {...fieldProps} onChange={(e) => onChange(e.target.value)} />
      )}
      {/* 비어 있어도 그려 둔다. 문구가 생기면 스크린리더가 바로 읽는다(aria-live) */}
      <p id={errorId} aria-live="polite" className={styles.error}>
        {error}
      </p>
    </div>
  );
}
