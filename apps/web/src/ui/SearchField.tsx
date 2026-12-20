'use client';

import { useRef } from 'react';
import { Search, XCircle } from 'lucide-react';
import Button from './Button';
import styles from './SearchField.module.css';
import fieldStyles from './TextField.module.css';

interface SearchFieldProps {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  /** 화면에 따로 둔 label과 이을 때 준다 */
  id?: string;
  onFocus?: () => void;
}

/** 검색 입력칸. 입력한 글자가 있으면 지우기 버튼이 생기고, 지운 뒤에는 이어서 입력할 수 있게 포커스를 입력칸에 둔다 */
export default function SearchField({ value, onChange, placeholder, id, onFocus }: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  return (
    <div className={styles.root}>
      <input
        ref={inputRef}
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        placeholder={placeholder}
        className={`${fieldStyles.field} ${styles.input}`}
      />
      <Search className={styles.icon} />
      {value && (
        <Button variant="ghost" size="icon-sm" className={styles.clear} onClick={handleClear} aria-label="검색어 지우기">
          <XCircle />
        </Button>
      )}
    </div>
  );
}
