import { act, fireEvent, render, screen } from '@testing-library/react';

import TickerText from './TickerText';

describe('TickerText', () => {
  /** jsdom은 넓이를 재지 않으므로 글자 폭을 정해 준다. 칸 폭은 134px */
  let textWidth = 0;

  beforeEach(() => {
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(134);
    jest.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(() => textWidth);
    Object.defineProperty(document, 'fonts', { value: new EventTarget(), configurable: true });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    Reflect.deleteProperty(document, 'fonts');
  });

  it('칸에 들어가면 한 번만 그리고, 넘치면 이어 붙여 흐르게 그린다', () => {
    textWidth = 100;
    const { unmount } = render(<TickerText text="짧은 제목" />);
    expect(screen.getAllByText('짧은 제목')).toHaveLength(1);
    unmount();

    textWidth = 300;
    render(<TickerText text="아주 긴 제목" />);
    expect(screen.getAllByText('아주 긴 제목')).toHaveLength(2);
  });

  it('웹 폰트를 받은 뒤 다시 재서, 대신 그린 글꼴로만 넘쳤던 글자는 흐르지 않는다', () => {
    textWidth = 160;
    render(<TickerText text="we cant be friends" />);
    expect(screen.getAllByText('we cant be friends')).toHaveLength(2);

    textWidth = 131;
    act(() => {
      document.fonts.dispatchEvent(new Event('loadingdone'));
    });
    expect(screen.getAllByText('we cant be friends')).toHaveLength(1);
  });

  it('데스크톱에서 마우스를 내리면 흐르던 글자를 처음 자리로 되돌리고 멈춘다', () => {
    textWidth = 300;
    const { container } = render(<TickerText text="아주 긴 제목" />);
    const track = container.querySelector<HTMLElement>('.track')!;
    // 브라우저가 흐르는 칸에 거는 CSS 애니메이션. jsdom에는 없어서, 1.5초쯤 흐른 것을 대신 둔다
    const animation = { currentTime: 1500 };
    Object.defineProperty(track, 'getAnimations', { value: () => [animation] });

    fireEvent.mouseEnter(track);
    expect(track.style.animationPlayState).toBe('running');

    fireEvent.mouseLeave(track);
    expect(track.style.animationPlayState).toBe('paused');
    expect(animation.currentTime).toBe(0);
  });
});
