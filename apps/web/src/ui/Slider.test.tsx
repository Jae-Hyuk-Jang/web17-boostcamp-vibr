import { fireEvent, render, screen } from '@testing-library/react';

import Slider from './Slider';

// jsdom에는 PointerEvent와 포인터 캡처가 없다. 누른 자리(clientX)를 넘기려고 MouseEvent로 흉내 낸다
class FakePointerEvent extends MouseEvent {
  pointerId: number;
  constructor(type: string, init: MouseEventInit & { pointerId?: number } = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 1;
  }
}

beforeAll(() => {
  Object.assign(window, { PointerEvent: FakePointerEvent });
  HTMLElement.prototype.setPointerCapture = jest.fn();
});

// 막대는 화면 왼쪽 100px에서 시작하고 너비가 200px이다
const renderSlider = (props: Partial<React.ComponentProps<typeof Slider>> = {}) => {
  const onChange = jest.fn();
  const onCommit = jest.fn();
  render(<Slider value={30} max={100} step={5} aria-label="재생 위치" valueText="30초" onChange={onChange} onCommit={onCommit} {...props} />);
  const slider = screen.getByRole('slider', { name: '재생 위치' });
  const area = slider.parentElement as HTMLElement;
  jest.spyOn(area, 'getBoundingClientRect').mockReturnValue({ left: 100, width: 200 } as DOMRect);
  return { slider, area, onChange, onCommit };
};

const fill = (area: HTMLElement) => (area.firstElementChild?.firstElementChild as HTMLElement).style.width;

describe('Slider', () => {
  it('스크린리더가 이름과 지금 값을 읽고, 키보드로 옮기면 바로 적용한다', () => {
    const { slider, onChange, onCommit } = renderSlider();

    expect(slider).toHaveAttribute('aria-valuetext', '30초');
    fireEvent.change(slider, { target: { value: '35' } });

    expect(onChange).toHaveBeenCalledWith(35);
    expect(onCommit).toHaveBeenCalledWith(35);
  });

  it('누른 자리로 가고, 끄는 동안 손을 따라가다가 손을 떼면 한 번만 적용한다', () => {
    const { area, onChange, onCommit } = renderSlider();

    fireEvent.pointerDown(area, { clientX: 150, button: 0 });
    expect(onChange).toHaveBeenLastCalledWith(25);
    fireEvent.pointerMove(area, { clientX: 260 });
    expect(onChange).toHaveBeenLastCalledWith(80);
    expect(fill(area)).toBe('80%');
    expect(onCommit).not.toHaveBeenCalled();

    fireEvent.pointerUp(area, { clientX: 260 });
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledWith(80);

    // 손을 뗀 뒤의 움직임은 끌기가 아니다
    fireEvent.pointerMove(area, { clientX: 120 });
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('막대 밖까지 끌어도 처음과 끝을 넘지 않는다', () => {
    const { area, onCommit } = renderSlider();

    fireEvent.pointerDown(area, { clientX: 150, button: 0 });
    fireEvent.pointerMove(area, { clientX: 999 });
    fireEvent.pointerUp(area);

    expect(onCommit).toHaveBeenCalledWith(100);
  });

  it('브라우저가 끌기를 가져가면(스크롤) 끌던 값을 버리고 다시 바깥 값을 보여 준다', () => {
    const { area, onCommit } = renderSlider();

    fireEvent.pointerDown(area, { clientX: 250, button: 0 });
    expect(fill(area)).toBe('75%');
    fireEvent.pointerCancel(area);

    expect(onCommit).not.toHaveBeenCalled();
    expect(fill(area)).toBe('30%');
  });

  it('꺼져 있으면 누르거나 끌어도 바뀌지 않는다', () => {
    const { slider, area, onChange, onCommit } = renderSlider({ disabled: true });

    fireEvent.pointerDown(area, { clientX: 250, button: 0 });
    fireEvent.pointerUp(area);

    expect(slider).toBeDisabled();
    expect(onChange).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();
  });
});
