import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import TextField from './TextField';

describe('TextField', () => {
  it('이름을 입력칸과 잇고, 고친 글을 그대로 넘긴다', () => {
    const onChange = jest.fn();
    render(<TextField label="닉네임" value="이름" onChange={onChange} />);

    const input = screen.getByRole('textbox', { name: '닉네임' });
    expect(input.tagName).toBe('INPUT');
    expect(screen.getByText('닉네임')).toBeVisible();

    fireEvent.change(input, { target: { value: '새 이름' } });
    expect(onChange).toHaveBeenCalledWith('새 이름');
  });

  it('rows를 주면 여러 줄 입력칸이 되고, 숨긴 이름도 스크린리더는 읽는다', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<TextField ref={ref} label="댓글" isLabelHidden rows={1} value="" onChange={jest.fn()} placeholder="댓글 달기" />);

    const textarea = screen.getByRole('textbox', { name: '댓글' });
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(ref.current).toBe(textarea);
    expect(screen.getByText('댓글')).toHaveClass('sr-only');
  });

  it('오류가 있으면 입력칸이 오류 상태가 되고, 스크린리더가 오류 문구를 설명으로 읽는다', () => {
    const { rerender } = render(<TextField label="소개" rows={4} value="" onChange={jest.fn()} />);

    const textarea = screen.getByRole('textbox', { name: '소개' });
    expect(textarea).not.toHaveAttribute('aria-invalid');
    expect(textarea).toHaveAccessibleDescription('');

    rerender(<TextField label="소개" rows={4} value="" onChange={jest.fn()} error="최대 255자까지 쓸 수 있습니다." />);
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAccessibleDescription('최대 255자까지 쓸 수 있습니다.');
  });

  it('글자 크기는 16px(text-base)이 기본이고, className으로 바꾼 값이 이긴다', () => {
    render(<TextField label="제목" isLabelHidden value="" onChange={jest.fn()} className="text-2xl font-black" />);

    const input = screen.getByRole('textbox', { name: '제목' });
    expect(input).toHaveClass('text-2xl', 'font-black');
    expect(input).not.toHaveClass('text-base', 'font-medium');
  });
});
