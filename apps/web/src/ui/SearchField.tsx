'use client';

import { useRef } from 'react';
import { Search, XCircle } from 'lucide-react';
import Button from './Button';
import { FIELD_CLASSNAME } from './TextField';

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
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        placeholder={placeholder}
        className={`${FIELD_CLASSNAME} py-2.5 pl-10 pr-11`}
      />
      <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-gray-2" />
      {value && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="absolute right-2 top-1/2 -translate-y-1/2"
          onClick={handleClear}
          aria-label="검색어 지우기"
          title="검색어 지우기"
        >
          <XCircle />
        </Button>
      )}
    </div>
  );
}
