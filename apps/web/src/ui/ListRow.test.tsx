import { fireEvent, render, screen } from '@testing-library/react';
import ListRow from './ListRow';

describe('ListRow — 목록의 한 줄', () => {
  it('onClick을 주면 그림과 글자가 버튼이 되고, 끝에 둔 버튼을 눌러도 onClick은 불리지 않는다', () => {
    const onPlay = jest.fn();
    const onRemove = jest.fn();
    render(
      <ul>
        <ListRow
          media={<span />}
          title="곡 제목"
          subtitle="가수"
          onClick={onPlay}
          after={
            <button type="button" onClick={onRemove}>
              빼기
            </button>
          }
        />
      </ul>,
    );

    fireEvent.click(screen.getByRole('button', { name: '빼기' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onPlay).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /곡 제목/ }));
    expect(onPlay).toHaveBeenCalledTimes(1);
  });

  it('onClick이 없으면 누를 수 있는 것으로 그리지 않고, 고른 줄은 aria-current로 알린다', () => {
    render(
      <ul>
        <ListRow media={<span />} title="곡 제목" isActive />
      </ul>,
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('listitem')).toHaveAttribute('aria-current', 'true');
  });
});
