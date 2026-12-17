import { fireEvent, renderHook } from '@testing-library/react';

import { pressBack } from '@/test-utils/layerTestUtils';
import { dismissWith, hasOpenLayer, useCloseOnBackOrEscape } from './useCloseOnBackOrEscape';

type Props = { isOpen: boolean; onClose: () => void };

const pressEscape = (init = {}) => fireEvent.keyDown(window, { key: 'Escape', ...init });
const goTo = (path: string) => history.pushState({}, '', path);

const setup = (initial: Partial<Props> = {}) => {
  const onClose = jest.fn();
  const view = renderHook((props: Props) => useCloseOnBackOrEscape(props), { initialProps: { isOpen: true, onClose, ...initial } });
  const close = () => view.rerender({ isOpen: false, onClose });
  const open = () => view.rerender({ isOpen: true, onClose });
  onClose.mockImplementation(() => close());
  return { ...view, onClose, open, close };
};

describe('useCloseOnBackOrEscape', () => {
  beforeEach(() => {
    goTo('/before');
    goTo('/page');
  });

  it('뒤로가기는 페이지를 떠나지 않고 닫는다', async () => {
    const { onClose } = setup();

    await pressBack();

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(location.pathname).toBe('/page');
  });

  it('Escape로 닫는다. 한글을 조합하는 중이거나 다른 키면 닫지 않는다', () => {
    const { onClose } = setup();

    pressEscape({ isComposing: true });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(onClose).not.toHaveBeenCalled();

    pressEscape();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('닫혀 있거나 화면에서 사라졌으면 반응하지 않는다', () => {
    const closed = setup({ isOpen: false });
    const gone = setup();
    expect(hasOpenLayer()).toBe(true);
    gone.unmount();

    pressEscape();

    expect(hasOpenLayer()).toBe(false);
    expect(closed.onClose).not.toHaveBeenCalled();
    expect(gone.onClose).not.toHaveBeenCalled();
  });

  it('닫는 함수가 바뀌면 바뀐 함수를 부른다', () => {
    const { rerender, onClose } = setup();
    const nextOnClose = jest.fn();

    rerender({ isOpen: true, onClose: nextOnClose });
    pressEscape();

    expect(nextOnClose).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  describe('뒤로가기가 아닌 방법으로 닫은 뒤(#327)', () => {
    it('몇 번을 열고 닫아도 뒤로가기 한 번에 이전 페이지로 간다', async () => {
      const { open } = setup();
      pressEscape();
      open();
      pressEscape();

      await pressBack();

      expect(location.pathname).toBe('/before');
    });

    it('열고 닫기를 되풀이해도 히스토리 항목이 하나만 쌓인다(브라우저는 50개까지만 남긴다)', () => {
      const { open } = setup();
      const lengthAfterFirstOpen = history.length;
      pressEscape();
      open();
      pressEscape();
      open();

      expect(history.length).toBe(lengthAfterFirstOpen);
      pressEscape();
    });

    it('닫으면서 다른 페이지로 갔다가 돌아와도, 그다음 뒤로가기 한 번에 이전 페이지로 간다', async () => {
      setup();
      pressEscape();
      goTo('/next');

      await pressBack();
      expect(location.pathname).toBe('/page');

      await pressBack();
      expect(location.pathname).toBe('/before');
    });

    it('남은 항목이 있는 페이지를 지나 다른 페이지를 오갈 때는 건너뛰지 않는다', async () => {
      setup();
      pressEscape();
      goTo('/next');
      goTo('/page');
      goTo('/last');

      await pressBack();
      expect(location.pathname).toBe('/page');
      await pressBack();
      expect(location.pathname).toBe('/next');
    });
  });

  describe('겹쳐 열렸을 때(검색 시트 위에 보관함 저장 모달)', () => {
    it('뒤로가기는 나중에 연 것만 닫고, 다음 뒤로가기가 아래 것을 닫는다', async () => {
      const sheet = setup();
      const modal = setup();

      await pressBack();
      expect(modal.onClose).toHaveBeenCalledTimes(1);
      expect(sheet.onClose).not.toHaveBeenCalled();

      await pressBack();
      expect(sheet.onClose).toHaveBeenCalledTimes(1);
      expect(location.pathname).toBe('/page');
    });

    it('위의 것을 Escape로 닫은 뒤에도 뒤로가기 한 번에 아래 것이 닫힌다', async () => {
      const sheet = setup();
      const modal = setup();

      pressEscape();
      expect(modal.onClose).toHaveBeenCalledTimes(1);
      expect(sheet.onClose).not.toHaveBeenCalled();

      await pressBack();
      expect(sheet.onClose).toHaveBeenCalledTimes(1);
      expect(location.pathname).toBe('/page');
    });

    // 브라우저는 한 이벤트의 리스너 사이에서도 React가 닫힘을 반영한다. 열린 것마다 리스너를 두면
    // 위의 것이 닫히자마자 아래 것이 자기가 맨 위라고 보고 함께 닫혔다
    it('위의 것이 닫히며 바로 다시 그려져도, 같은 Escape로 아래 것까지 닫지 않는다', () => {
      const modal = setup({ isOpen: false });
      const sheet = setup();
      modal.open();

      // act로 감싸지 않아야 리스너 안의 다시 그리기가 다음 리스너보다 먼저 끝난다(브라우저와 같다)
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

      expect(modal.onClose).toHaveBeenCalledTimes(1);
      expect(sheet.onClose).not.toHaveBeenCalled();
    });
  });
});

describe('dismissWith — Base UI가 알려 주는 닫기', () => {
  const details = (reason: string) => ({ reason, cancel: jest.fn(), allowPropagation: jest.fn() });

  it('배경을 누른 것은 닫고, Escape는 닫지 않고 window의 리스너까지 올려 보낸다', () => {
    const onClose = jest.fn();

    const escape = details('escape-key');
    dismissWith(onClose)(false, escape);
    expect(onClose).not.toHaveBeenCalled();
    expect(escape.cancel).toHaveBeenCalled();
    expect(escape.allowPropagation).toHaveBeenCalled();

    dismissWith(onClose)(false, details('outside-press'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
