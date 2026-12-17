import { renderHook } from '@testing-library/react';

import useAutoResizeTextarea from './useAutoResizeTextarea';

// jsdom은 레이아웃을 계산하지 않아, 브라우저가 잴 값을 정해 둔다. 테두리는 위아래 2px씩이다
const textareaMeasuring = (scrollHeight: number) => {
  const el = document.createElement('textarea');
  Object.defineProperties(el, {
    scrollHeight: { value: scrollHeight },
    clientHeight: { value: 32 },
    offsetHeight: { value: 36 },
  });
  return el;
};

// ref에 입력칸을 붙인 뒤 값이 바뀌면 높이를 다시 잰다
const resize = (el: HTMLTextAreaElement) => {
  const { result, rerender } = renderHook(({ value }) => useAutoResizeTextarea(value, { maxHeightPx: 120 }), { initialProps: { value: '' } });
  result.current.current = el;
  rerender({ value: '글' });
  return el.style.height;
};

describe('useAutoResizeTextarea', () => {
  it('글 높이에 테두리를 더해, 한 줄일 때도 안쪽이 넘치지 않게 한다', () => {
    expect(resize(textareaMeasuring(36))).toBe('40px');
  });

  it('최대 높이를 넘지 않는다', () => {
    expect(resize(textareaMeasuring(300))).toBe('120px');
  });
});
