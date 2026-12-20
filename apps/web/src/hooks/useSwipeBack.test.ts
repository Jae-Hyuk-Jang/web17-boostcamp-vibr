import type { TouchEvent } from 'react';
import { act, renderHook } from '@testing-library/react';

import useSwipeBack from './useSwipeBack';

const mockBack = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ back: mockBack }) }));

// 화면 폭 390px: 117px보다 더 밀어야 뒤로 간다
const WIDTH = 390;

const setup = () => {
  const { result } = renderHook(() => useSwipeBack<HTMLDivElement>());
  const page = document.createElement('div');
  const carousel = document.createElement('div');
  carousel.setAttribute('data-swipe-carousel', '');
  page.append(carousel);
  (result.current.ref as { current: HTMLDivElement }).current = page;

  const touch = (x: number, y: number, target: HTMLElement = page) =>
    ({ touches: [{ clientX: x, clientY: y }], changedTouches: [{ clientX: x, clientY: y }], target }) as unknown as TouchEvent;
  const swipe = (from: [number, number], to: [number, number], target?: HTMLElement) => {
    const { onTouchStart, onTouchMove, onTouchEnd } = result.current.swipeHandlers;
    onTouchStart(touch(...from, target));
    onTouchMove(touch(...to, target));
    onTouchEnd(touch(...to, target));
  };
  return { page, carousel, swipe };
};

beforeEach(() => {
  jest.useFakeTimers();
  mockBack.mockClear();
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: WIDTH });
});
afterEach(() => jest.useRealTimers());

describe('useSwipeBack', () => {
  it('오른쪽으로 화면 폭의 30%보다 더 밀면 밀려 나간 뒤 뒤로 간다', () => {
    const { page, swipe } = setup();
    swipe([20, 300], [160, 305]);
    expect(page.style.transform).toBe('translateX(100%)');
    expect(mockBack).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(300));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('덜 밀면 제자리로 돌아오고, 세로로 움직이면 따라가지 않는다', () => {
    const { page, swipe } = setup();
    swipe([20, 300], [100, 305]);
    expect(page.style.transform).toBe('translateX(0)');

    page.style.transform = '';
    swipe([20, 300], [60, 500]);
    expect(page.style.transform).toBe('');
    act(() => jest.advanceTimersByTime(300));
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('사진 위에서 시작한 터치는 첫 손짓이어도 화면을 끌지 않는다', () => {
    const { page, carousel, swipe } = setup();
    // 지난 시작점(처음에는 0,0)으로 재면 오른쪽으로 길게 민 것이 된다
    swipe([270, 256], [385, 256], carousel);
    expect(page.style.transform).toBe('');
    act(() => jest.advanceTimersByTime(300));
    expect(mockBack).not.toHaveBeenCalled();
  });
});
