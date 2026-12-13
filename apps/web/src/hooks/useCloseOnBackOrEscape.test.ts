import { act, fireEvent, renderHook } from '@testing-library/react';

import { useCloseOnBackOrEscape } from './useCloseOnBackOrEscape';

type Props = { isOpen: boolean; onClose: () => void; layer: string };

const pressBack = () => act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
const pressEscape = () => fireEvent.keyDown(window, { key: 'Escape' });

describe('useCloseOnBackOrEscape', () => {
  let pushState: jest.SpyInstance;

  beforeEach(() => {
    pushState = jest.spyOn(window.history, 'pushState').mockImplementation(() => undefined);
  });

  afterEach(() => {
    pushState.mockRestore();
  });

  const setup = (initial: Partial<Props> = {}) => {
    const onClose = jest.fn();
    const view = renderHook((props: Props) => useCloseOnBackOrEscape(props), {
      initialProps: { isOpen: false, onClose, layer: 'panel', ...initial },
    });
    return { onClose, ...view };
  };

  it('열릴 때 히스토리 항목을 하나 쌓는다', () => {
    const { rerender, onClose } = setup();
    expect(pushState).not.toHaveBeenCalled();

    rerender({ isOpen: true, onClose, layer: 'panel' });

    expect(pushState).toHaveBeenCalledTimes(1);
    expect(pushState).toHaveBeenCalledWith({ vibrLayer: 'panel' }, '');
  });

  it('열린 채로 다시 그려져도 항목을 더 쌓지 않는다', () => {
    const { rerender, onClose } = setup({ isOpen: true });

    rerender({ isOpen: true, onClose, layer: 'panel' });
    rerender({ isOpen: true, onClose: jest.fn(), layer: 'panel' });

    expect(pushState).toHaveBeenCalledTimes(1);
  });

  it('열린 채로 layer가 바뀌면 항목을 하나 더 쌓는다', () => {
    const { rerender, onClose } = setup({ isOpen: true, layer: 'modal:LOGIN' });

    rerender({ isOpen: true, onClose, layer: 'modal:WRITE' });

    expect(pushState).toHaveBeenCalledTimes(2);
    expect(pushState).toHaveBeenLastCalledWith({ vibrLayer: 'modal:WRITE' }, '');
  });

  it('닫힐 때는 항목을 쌓지 않는다', () => {
    const { rerender, onClose } = setup({ isOpen: true });

    rerender({ isOpen: false, onClose, layer: 'panel' });

    expect(pushState).toHaveBeenCalledTimes(1);
  });

  it('열려 있을 때 뒤로가기를 하면 닫는다', () => {
    const { onClose } = setup({ isOpen: true });

    pressBack();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('열려 있을 때 Escape를 누르면 닫는다', () => {
    const { onClose } = setup({ isOpen: true });

    pressEscape();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('닫혀 있으면 뒤로가기와 Escape에 반응하지 않는다', () => {
    const { onClose } = setup({ isOpen: false });

    pressBack();
    pressEscape();

    expect(onClose).not.toHaveBeenCalled();
  });

  it('Escape가 아닌 키에는 반응하지 않는다', () => {
    const { onClose } = setup({ isOpen: true });

    fireEvent.keyDown(window, { key: 'Enter' });

    expect(onClose).not.toHaveBeenCalled();
  });

  it('닫는 함수가 바뀌면 바뀐 함수를 부른다', () => {
    const { rerender, onClose } = setup({ isOpen: true });
    const nextOnClose = jest.fn();

    rerender({ isOpen: true, onClose: nextOnClose, layer: 'panel' });
    pressEscape();

    expect(nextOnClose).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('화면에서 사라지면 더 이상 반응하지 않는다', () => {
    const { unmount, onClose } = setup({ isOpen: true });

    unmount();
    pressBack();
    pressEscape();

    expect(onClose).not.toHaveBeenCalled();
  });
});
