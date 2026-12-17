import type { ReactNode } from 'react';

type Props = {
  checked: boolean;
  onChange: (next: boolean) => void;
} & (
  | { children: ReactNode; 'aria-label'?: undefined }
  // 화면에 글자가 없으면 스크린리더가 읽을 이름을 꼭 받는다
  | { children?: undefined; 'aria-label': string }
);

/** 체크박스. 옆의 글자를 눌러도 켜고 끈다. 브라우저의 체크박스를 앱 색으로만 바꿔, 키보드와 스크린리더에서 그대로 쓸 수 있다 */
export default function Checkbox({ checked, onChange, children, 'aria-label': ariaLabel }: Props) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={ariaLabel}
        className="size-5 shrink-0 cursor-pointer accent-primary"
      />
      {children}
    </label>
  );
}
