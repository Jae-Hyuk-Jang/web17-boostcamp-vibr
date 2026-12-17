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

  describe('겹쳐 열렸을 때(검색 시트 위에 보관함 저장 모달)', () => {
    const openTwo = () => {
      const sheet = setup({ isOpen: true, layer: 'search' });
      const modal = setup({ isOpen: true, layer: 'modal:PLAYLIST_PICKER' });
      return { sheet, modal };
    };

    it('뒤로가기는 나중에 연 것만 닫고, 그것이 닫힌 뒤의 뒤로가기는 아래 것을 닫는다', () => {
      const { sheet, modal } = openTwo();

      pressBack();
      expect(modal.onClose).toHaveBeenCalledTimes(1);
      expect(sheet.onClose).not.toHaveBeenCalled();

      modal.rerender({ isOpen: false, onClose: modal.onClose, layer: 'modal:PLAYLIST_PICKER' });
      pressBack();
      expect(sheet.onClose).toHaveBeenCalledTimes(1);
      expect(modal.onClose).toHaveBeenCalledTimes(1);
    });

    it('Escape도 나중에 연 것만 닫는다', () => {
      const { sheet, modal } = openTwo();

      pressEscape();

      expect(modal.onClose).toHaveBeenCalledTimes(1);
      expect(sheet.onClose).not.toHaveBeenCalled();
    });

    // 브라우저는 한 이벤트의 리스너 사이에서도 React가 닫힘을 반영한다. 모달 리스너가 먼저 등록돼 있고(앱에서 ModalContainer가 먼저 마운트된다)
    // 모달이 닫히자마자 목록에서 빠지면, 같은 뒤로가기를 받은 시트가 자기가 맨 위라고 보고 함께 닫혔다
    it('위의 것이 닫히며 바로 다시 그려져도, 같은 뒤로가기·Escape로 아래 것까지 닫지 않는다', () => {
      const modal = setup({ isOpen: false, layer: 'modal:PLAYLIST_PICKER' });
      const sheet = setup({ isOpen: true, layer: 'search' });
      const closeModalNow = () => modal.rerender({ isOpen: false, onClose: closeModalNow, layer: 'modal:PLAYLIST_PICKER' });
      const onModalClose = jest.fn(closeModalNow);
      const openModal = () => modal.rerender({ isOpen: true, onClose: onModalClose, layer: 'modal:PLAYLIST_PICKER' });

      // act로 감싸지 않아야 리스너 안의 다시 그리기가 다음 리스너보다 먼저 끝난다(브라우저와 같다)
      openModal();
      window.dispatchEvent(new PopStateEvent('popstate'));
      openModal();
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

      expect(onModalClose).toHaveBeenCalledTimes(2);
      expect(sheet.onClose).not.toHaveBeenCalled();
    });

    it('위의 것이 화면에서 사라지면 아래 것이 다시 닫힌다', () => {
      const { sheet, modal } = openTwo();

      modal.unmount();
      pressEscape();

      expect(sheet.onClose).toHaveBeenCalledTimes(1);
    });
  });
});
