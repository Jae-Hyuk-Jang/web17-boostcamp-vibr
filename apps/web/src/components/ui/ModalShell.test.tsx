import { render, screen, fireEvent } from '@testing-library/react';

import ModalShell from './ModalShell';
import { MODAL_Z_INDEX } from '@/constants';

describe('ModalShell', () => {
  it('closeOnBackdrop이 true(기본값)일 때 배경을 클릭하면 onClose가 호출된다', () => {
    const onClose = jest.fn();
    render(
      <ModalShell onClose={onClose}>
        <div>panel</div>
      </ModalShell>,
    );

    fireEvent.mouseDown(screen.getByRole('dialog'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closeOnBackdrop이 false일 때 배경을 클릭해도 onClose가 호출되지 않는다', () => {
    const onClose = jest.fn();
    render(
      <ModalShell onClose={onClose} closeOnBackdrop={false}>
        <div>panel</div>
      </ModalShell>,
    );

    fireEvent.mouseDown(screen.getByRole('dialog'));

    expect(onClose).not.toHaveBeenCalled();
  });

  it('패널(children) 내부를 클릭하면 onClose가 호출되지 않는다', () => {
    const onClose = jest.fn();
    render(
      <ModalShell onClose={onClose}>
        <div data-testid="panel">panel</div>
      </ModalShell>,
    );

    fireEvent.mouseDown(screen.getByTestId('panel'));

    expect(onClose).not.toHaveBeenCalled();
  });

  it('role="dialog", aria-modal="true"로 렌더링된다', () => {
    render(
      <ModalShell onClose={jest.fn()}>
        <div>panel</div>
      </ModalShell>,
    );

    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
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
    expect(panel()).toHaveClass('max-w-md');

    rerender(
      <ModalShell onClose={jest.fn()} size="lg">
        <div data-testid="content">panel</div>
      </ModalShell>,
    );
    expect(panel()).toHaveClass('max-w-2xl');
  });

  it('isDesktopOnly면 좁은 화면에서는 숨긴다', () => {
    render(
      <ModalShell onClose={jest.fn()} isDesktopOnly>
        <div>panel</div>
      </ModalShell>,
    );

    expect(screen.getByRole('dialog')).toHaveClass('hidden', 'lg:flex');
  });

  it('z-index 클래스가 MODAL_Z_INDEX 상수와 일치한다', () => {
    render(
      <ModalShell onClose={jest.fn()}>
        <div>panel</div>
      </ModalShell>,
    );

    expect(screen.getByRole('dialog')).toHaveClass(MODAL_Z_INDEX);
  });
});
