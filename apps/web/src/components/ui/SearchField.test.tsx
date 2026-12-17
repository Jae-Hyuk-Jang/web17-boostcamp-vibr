import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import SearchField from './SearchField';

function Example() {
  const [value, setValue] = useState('');
  return <SearchField value={value} onChange={setValue} placeholder="음악 검색" />;
}
const input = () => screen.getByPlaceholderText('음악 검색');
const clearButton = () => screen.queryByRole('button', { name: '검색어 지우기' });

describe('SearchField — 검색 입력칸', () => {
  it('입력한 글자가 있을 때만 지우기 버튼이 있고, 지우면 바로 이어서 입력할 수 있다', () => {
    render(<Example />);
    expect(clearButton()).not.toBeInTheDocument();

    fireEvent.change(input(), { target: { value: 'song' } });
    fireEvent.click(clearButton()!);

    expect(input()).toHaveValue('');
    expect(input()).toHaveFocus();
    expect(clearButton()).not.toBeInTheDocument();
  });
});
