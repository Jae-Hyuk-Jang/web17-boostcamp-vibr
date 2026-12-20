import styles from './FilterTabs.module.css';

interface FilterTabsProps<T extends string> {
  /** 무엇을 고르는 버튼들인지. 스크린리더가 읽는다 */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}

/**
 * 하나만 고르는 버튼 묶음(검색 대상: 음원, 사용자, 유튜브).
 * 패널을 갈아 끼우는 탭이 아니라 같은 목록의 조건을 바꾸는 것이라, 고른 것을 눌림 상태(aria-pressed)로 알린다.
 */
export default function FilterTabs<T extends string>({ label, options, value, onChange }: FilterTabsProps<T>) {
  return (
    <div role="group" aria-label={label} className={styles.tabs}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)} className={styles.tab}>
          {option.label}
        </button>
      ))}
    </div>
  );
}
