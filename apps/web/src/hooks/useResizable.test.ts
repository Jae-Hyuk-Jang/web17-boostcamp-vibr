import { act, renderHook } from '@testing-library/react';

import { useResizable } from './useResizable';
import { readStorage, writeStorage } from '@/utils/storage';

const STORAGE_KEY = 'test:width';

/** 손잡이를 startX에서 잡아 endX까지 끌고 놓는다 */
const drag = (onPointerDown: (e: React.PointerEvent) => void, startX: number, endX: number) => {
  act(() => {
    onPointerDown({
      clientX: startX,
      pointerId: 1,
      preventDefault: () => undefined,
      target: { setPointerCapture: () => undefined },
    } as unknown as React.PointerEvent);
  });
  act(() => {
    window.dispatchEvent(Object.assign(new Event('pointermove'), { clientX: endX }));
  });
  act(() => {
    window.dispatchEvent(new Event('pointerup'));
  });
};

describe('useResizable', () => {
  beforeEach(() => localStorage.clear());

  it('오른쪽 가장자리를 끈 만큼 넓어지고, 손을 뗀 너비를 저장한다', () => {
    const { result } = renderHook(() => useResizable({ defaultWidth: 300, min: 200, max: 600, direction: 'right', storageKey: STORAGE_KEY }));

    drag(result.current.onPointerDown, 100, 220);

    expect(result.current.width).toBe(420);
    expect(result.current.isDragging).toBe(false);
    expect(readStorage('local', STORAGE_KEY)).toBe('420');
  });

  it('왼쪽 가장자리는 왼쪽으로 끌면 넓어지고, 최소·최대를 넘지 않는다', () => {
    const { result } = renderHook(() => useResizable({ defaultWidth: 300, min: 200, max: 600, direction: 'left', storageKey: STORAGE_KEY }));

    drag(result.current.onPointerDown, 500, 0);
    expect(result.current.width).toBe(600);

    drag(result.current.onPointerDown, 0, 900);
    expect(result.current.width).toBe(200);
    expect(readStorage('local', STORAGE_KEY)).toBe('200');
  });

  it('누르기만 하고 떼면 너비가 그대로이고 그 너비를 저장한다', () => {
    const { result } = renderHook(() => useResizable({ defaultWidth: 300, min: 200, max: 600, direction: 'right', storageKey: STORAGE_KEY }));

    act(() => {
      result.current.onPointerDown({
        clientX: 100,
        pointerId: 1,
        preventDefault: () => undefined,
        target: { setPointerCapture: () => undefined },
      } as unknown as React.PointerEvent);
    });
    act(() => {
      window.dispatchEvent(new Event('pointerup'));
    });

    expect(result.current.width).toBe(300);
    expect(readStorage('local', STORAGE_KEY)).toBe('300');
  });

  it('저장한 너비로 다시 시작한다', () => {
    writeStorage('local', STORAGE_KEY, '450');
    const { result } = renderHook(() => useResizable({ defaultWidth: 300, min: 200, max: 600, direction: 'right', storageKey: STORAGE_KEY }));

    expect(result.current.width).toBe(450);
  });
});
