import { fireEvent, render, screen } from '@testing-library/react';

import ListRowControls from './ListRowControls';

const renderControls = (props: Partial<Parameters<typeof ListRowControls>[0]> = {}) => {
  const handlers = { onMoveUp: jest.fn(), onMoveDown: jest.fn() };
  render(<ListRowControls isFirst={false} isLast={false} {...handlers} {...props} />);
  return handlers;
};

describe('ListRowControls', () => {
  it('위로와 아래로를 누르면 각자의 함수를 부른다', () => {
    const handlers = renderControls();

    fireEvent.click(screen.getByRole('button', { name: '위로' }));
    fireEvent.click(screen.getByRole('button', { name: '아래로' }));

    expect(handlers.onMoveUp).toHaveBeenCalledTimes(1);
    expect(handlers.onMoveDown).toHaveBeenCalledTimes(1);
  });

  it('맨 위 행은 위로를, 맨 아래 행은 아래로를 끈다', () => {
    renderControls({ isFirst: true, isLast: true });

    expect(screen.getByRole('button', { name: '위로' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '아래로' })).toBeDisabled();
  });

  it('onRemove를 주면 그 이름의 빼기 버튼을 그리고, 주지 않으면 그리지 않는다', () => {
    const onRemove = jest.fn();
    const { unmount } = render(
      <ListRowControls isFirst isLast={false} onMoveUp={jest.fn()} onMoveDown={jest.fn()} onRemove={onRemove} removeLabel="곡 빼기" />,
    );

    fireEvent.click(screen.getByRole('button', { name: '곡 빼기' }));
    expect(onRemove).toHaveBeenCalledTimes(1);

    unmount();
    renderControls();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });
});
