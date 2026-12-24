import { useState } from 'react';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';

import ModalShell from './ModalShell';
import { MODAL_Z_INDEX } from '@/constants';
import { clickBackdrop, pressBack } from '@/test-utils/layerTestUtils';

describe('ModalShell', () => {
  it('closeOnBackdrop이 true(기본값)일 때 배경을 클릭하면 onClose가 호출된다', () => {
    const onClose = jest.fn();
    render(
      <ModalShell onClose={onClose}>
        <div>panel</div>
      </ModalShell>,
    );

    clickBackdrop();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closeOnBackdrop이 false일 때 배경을 클릭해도 onClose가 호출되지 않는다', () => {
    const onClose = jest.fn();
    render(
      <ModalShell onClose={onClose} closeOnBackdrop={false}>
        <div>panel</div>
      </ModalShell>,
    );

    clickBackdrop();

    expect(onClose).not.toHaveBeenCalled();
  });

  it('패널(children) 내부를 클릭하면 onClose가 호출되지 않는다', () => {
    const onClose = jest.fn();
    render(
      <ModalShell onClose={onClose}>
        <div data-testid="panel">panel</div>
      </ModalShell>,
    );

    fireEvent.click(screen.getByTestId('panel'));

    expect(onClose).not.toHaveBeenCalled();
  });

  it('열면 포커스가 패널로 가고, 뒤의 화면은 스크린리더에서 숨기며, 닫으면 포커스가 돌아온다', async () => {
    function Page() {
      const [isOpen, setIsOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setIsOpen(true)}>
            열기
          </button>
          {isOpen && (
            <ModalShell onClose={() => setIsOpen(false)} title="로그인">
              <input aria-label="이름" />
            </ModalShell>
          )}
        </>
      );
    }
    render(<Page />);
    const opener = screen.getByRole('button', { name: '열기' });
    opener.focus();
    fireEvent.click(opener);

    await waitFor(() => expect(screen.getByRole('dialog', { name: '로그인' })).toHaveFocus());
    expect(screen.queryByRole('button', { name: '열기' })).not.toBeInTheDocument();

    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('안에 autoFocus를 둔 입력칸이 있으면 포커스를 옮기지 않는다', async () => {
    render(
      <ModalShell onClose={jest.fn()}>
        <input autoFocus />
      </ModalShell>,
    );
    await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('뒤로가기로 닫는다', async () => {
    const onClose = jest.fn();
    render(
      <ModalShell onClose={onClose}>
        <div>panel</div>
      </ModalShell>,
    );

    await pressBack();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('제목을 주면 제목줄을 그리고, 그 제목이 대화상자의 이름이 된다. 닫기 버튼을 누르면 닫는다', () => {
    const onClose = jest.fn();
    render(
      <ModalShell onClose={onClose} title="로그인">
        <div>panel</div>
      </ModalShell>,
    );

    expect(screen.getByRole('dialog', { name: '로그인' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '로그인' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('제목이 없으면 제목줄과 닫기 버튼을 그리지 않고, ariaLabel이 이름이 된다', () => {
    render(
      <ModalShell onClose={jest.fn()} ariaLabel="플레이리스트 상세">
        <div>panel</div>
      </ModalShell>,
    );

    expect(screen.getByRole('dialog', { name: '플레이리스트 상세' })).toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '닫기' })).not.toBeInTheDocument();
  });

  it('패널 너비는 정해진 단계에서 고른다(기본은 sm)', () => {
    const { rerender } = render(
      <ModalShell onClose={jest.fn()}>
        <div data-testid="content">panel</div>
      </ModalShell>,
    );
    const panel = () => screen.getByTestId('content').parentElement as HTMLElement;
    expect(panel()).toHaveAttribute('data-size', 'sm');

    rerender(
      <ModalShell onClose={jest.fn()} size="lg">
        <div data-testid="content">panel</div>
      </ModalShell>,
    );
    expect(panel()).toHaveAttribute('data-size', 'lg');
  });

  it('모달 층(MODAL_Z_INDEX)에 그린다', () => {
    render(
      <ModalShell onClose={jest.fn()}>
        <div>panel</div>
      </ModalShell>,
    );

    expect(screen.getByRole('dialog').parentElement).toHaveStyle({ zIndex: String(MODAL_Z_INDEX) });
  });
});
