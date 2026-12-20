import { render, screen, fireEvent } from '@testing-library/react';

import NowPlayingControlsStatic from './NowPlayingControlsStatic';

const renderControls = (props: Partial<Parameters<typeof NowPlayingControlsStatic>[0]> = {}) => {
  const handlers = { onClearPlayError: jest.fn(), onTogglePlay: jest.fn(), onPrev: jest.fn(), onNext: jest.fn(), onVolumeChange: jest.fn() };
  render(<NowPlayingControlsStatic enabled isPlaying={false} canPrev canNext volume={50} {...handlers} {...props} />);
  return handlers;
};

describe('NowPlayingControlsStatic', () => {
  it('재생할 곡이 있으면 이전·재생·다음을 누를 수 있고, 누르면 재생 오류를 지운 뒤 동작한다', () => {
    const handlers = renderControls();

    fireEvent.click(screen.getByRole('button', { name: '이전 곡' }));
    fireEvent.click(screen.getByRole('button', { name: '재생' }));
    fireEvent.click(screen.getByRole('button', { name: '다음 곡' }));

    expect(handlers.onPrev).toHaveBeenCalledTimes(1);
    expect(handlers.onTogglePlay).toHaveBeenCalledTimes(1);
    expect(handlers.onNext).toHaveBeenCalledTimes(1);
    expect(handlers.onClearPlayError).toHaveBeenCalledTimes(3);
  });

  it('재생할 곡이 없으면 세 버튼 모두 꺼져 눌러도 동작하지 않는다', () => {
    const handlers = renderControls({ enabled: false });

    for (const name of ['이전 곡', '재생', '다음 곡']) {
      const button = screen.getByRole('button', { name });
      expect(button).toBeDisabled();
      fireEvent.click(button);
    }

    expect(handlers.onPrev).not.toHaveBeenCalled();
    expect(handlers.onTogglePlay).not.toHaveBeenCalled();
    expect(handlers.onNext).not.toHaveBeenCalled();
  });

  it.each([
    [{ canPrev: false }, '이전 곡 없음', '다음 곡'],
    [{ canNext: false }, '다음 곡 없음', '이전 곡'],
  ])('앞뒤 곡이 없으면 그쪽 버튼만 꺼지고 이름이 바뀐다(%o)', (props, offName, onName) => {
    const handlers = renderControls(props);

    fireEvent.click(screen.getByRole('button', { name: offName }));
    expect(screen.getByRole('button', { name: offName })).toBeDisabled();
    expect(screen.getByRole('button', { name: onName })).toBeEnabled();
    expect(handlers.onPrev).not.toHaveBeenCalled();
    expect(handlers.onNext).not.toHaveBeenCalled();
  });
});
