import { createRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { X } from 'lucide-react';

import Button from './Button';

describe('Button', () => {
  // 모양은 Button.module.css가 data-variant·data-size를 보고 그린다. 색과 크기 자체는 브라우저에서만 확인된다
  it('기본값은 primary, md, type="button"이다', () => {
    render(<Button>등록</Button>);

    const button = screen.getByRole('button', { name: '등록' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('data-variant', 'primary');
    expect(button).toHaveAttribute('data-size', 'md');
  });

  it.each(['secondary', 'danger', 'ghost', 'link'] as const)('variant="%s"를 스타일이 보는 속성으로 넘긴다', (variant) => {
    render(
      <Button variant={variant} size="sm">
        버튼
      </Button>,
    );

    const button = screen.getByRole('button', { name: '버튼' });
    expect(button).toHaveAttribute('data-variant', variant);
    expect(button).toHaveAttribute('data-size', 'sm');
  });

  it('아이콘 버튼은 aria-label이 이름이 된다', () => {
    render(
      <Button variant="ghost" size="icon" aria-label="닫기">
        <X />
      </Button>,
    );

    expect(screen.getByRole('button', { name: '닫기' })).toHaveAttribute('data-size', 'icon');
  });

  it('아이콘 버튼은 마우스를 올리면 aria-label을 안내로 보여 주고, title을 주면 그 문구를 쓴다', () => {
    render(
      <>
        <Button size="icon" aria-label="닫기">
          <X />
        </Button>
        <Button size="icon" aria-label="전송" title="로그인 후 사용 가능">
          <X />
        </Button>
        <Button aria-label="전체 재생, 3곡">전체 재생</Button>
      </>,
    );

    expect(screen.getByRole('button', { name: '닫기' })).toHaveAttribute('title', '닫기');
    expect(screen.getByRole('button', { name: '전송' })).toHaveAttribute('title', '로그인 후 사용 가능');
    // 글자가 있는 버튼은 글자가 보이므로 안내를 덧붙이지 않는다
    expect(screen.getByRole('button', { name: '전체 재생, 3곡' })).not.toHaveAttribute('title');
  });

  it('아이콘 버튼에 aria-label이 없으면 타입 검사가 막는다', () => {
    // @ts-expect-error 아이콘만 있는 버튼은 읽을 글자가 없어 aria-label을 꼭 받는다
    render(<Button size="icon" />);

    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('className은 버튼의 클래스에 더한다(같은 속성에서는 className이 이긴다: 버튼의 스타일이 Tailwind보다 낮은 층에 있다)', () => {
    render(<Button className="hidden w-full lg:inline-flex">저장</Button>);

    const button = screen.getByRole('button', { name: '저장' });
    expect(button).toHaveClass('button', 'hidden', 'w-full', 'lg:inline-flex');
  });

  it('요청 중에는 누를 수 없고 스피너를 보여 주며, 이름은 그대로 읽힌다', () => {
    const handleClick = jest.fn();
    render(
      <Button isLoading onClick={handleClick}>
        저장
      </Button>,
    );

    const button = screen.getByRole('button', { name: '저장' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button.querySelector('.spinner')).toBeInTheDocument();

    fireEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('loadingText를 주면 요청 중에 글자 대신 그 문구를 보여 준다', () => {
    const { rerender } = render(<Button loadingText="저장 중…">저장</Button>);
    expect(screen.getByRole('button', { name: '저장' })).not.toHaveAttribute('aria-busy');

    rerender(
      <Button isLoading loadingText="저장 중…">
        저장
      </Button>,
    );
    expect(screen.getByRole('button', { name: '저장 중…' })).toBeDisabled();
  });

  it('ref와 type 같은 button 속성을 그대로 넘긴다', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button ref={ref} type="submit" disabled>
        제출
      </Button>,
    );

    const button = screen.getByRole('button', { name: '제출' });
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toBeDisabled();
  });
});
