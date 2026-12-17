import { fireEvent, render, screen } from '@testing-library/react';

import ListRowControls from './ListRowControls';

describe('ListRowControls', () => {
  it('위로와 아래로를 누르면 지금 자리와 옮길 자리를 준다', () => {
    const onMove = jest.fn();
    render(<ListRowControls index={1} count={3} onMove={onMove} />);

    fireEvent.click(screen.getByRole('button', { name: '위로' }));
    fireEvent.click(screen.getByRole('button', { name: '아래로' }));

    expect(onMove.mock.calls).toEqual([
      [1, 0],
      [1, 2],
    ]);
  });

  it('맨 위 행은 위로를, 맨 아래 행은 아래로를 끈다', () => {
    const { rerender } = render(<ListRowControls index={0} count={2} onMove={jest.fn()} />);
    expect(screen.getByRole('button', { name: '위로' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '아래로' })).toBeEnabled();

    rerender(<ListRowControls index={1} count={2} onMove={jest.fn()} />);
    expect(screen.getByRole('button', { name: '위로' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '아래로' })).toBeDisabled();
  });

  it('onRemove를 주면 그 이름의 빼기 버튼을 그리고, 주지 않으면 그리지 않는다', () => {
    const onRemove = jest.fn();
    const { rerender } = render(<ListRowControls index={0} count={2} onMove={jest.fn()} onRemove={onRemove} removeLabel="곡 빼기" />);

    fireEvent.click(screen.getByRole('button', { name: '곡 빼기' }));
    expect(onRemove).toHaveBeenCalledTimes(1);

    rerender(<ListRowControls index={0} count={2} onMove={jest.fn()} />);
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });
});
