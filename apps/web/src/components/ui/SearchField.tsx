'use client';

import { useRef } from 'react';
import { Search, XCircle } from 'lucide-react';
import Button from './Button';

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
      {/* 글자 크기가 16px보다 작으면 iOS Safari가 포커스할 때 화면을 확대한다 */}
      <input
        ref={inputRef}
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        placeholder={placeholder}
        className="w-full rounded-xl border-2 border-primary bg-white py-2.5 pl-10 pr-11 text-base font-medium text-primary transition-shadow placeholder:text-gray-2 focus:outline-none focus:ring-2 focus:ring-accent-cyan"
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
