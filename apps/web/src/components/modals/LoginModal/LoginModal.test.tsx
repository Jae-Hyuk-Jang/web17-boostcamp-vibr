import { render, screen, fireEvent } from '@testing-library/react';

import { LoginModal } from './LoginModal';
import { useModalStore, MODAL_TYPES } from '@/stores/useModalStore';
import { createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

describe('LoginModal — 배경 클릭/닫기 버튼 특성화 테스트 (#66)', () => {
  beforeEach(() => {
    useModalStore.setState({ isOpen: true, modalType: MODAL_TYPES.LOGIN, modalProps: {} });
  });

  it('배경을 클릭하면 모달이 닫힌다', () => {
    const { container } = render(<LoginModal />, { wrapper: createQueryClientWrapper() });

    fireEvent.mouseDown(container.firstChild as HTMLElement);

    expect(useModalStore.getState().isOpen).toBe(false);
  });

  it('닫기 버튼을 클릭하면 모달이 닫힌다', () => {
    render(<LoginModal />, { wrapper: createQueryClientWrapper() });

    fireEvent.click(screen.getByRole('button', { name: '닫기' }));

    expect(useModalStore.getState().isOpen).toBe(false);
  });

  it('넘겨받은 오류 코드를 안내 문구로 보여 준다', () => {
    useModalStore.getState().openModal(MODAL_TYPES.LOGIN, { authError: 'state_mismatch' });

    render(<LoginModal />, { wrapper: createQueryClientWrapper() });

    expect(screen.getByText('로그인 세션이 만료됐어요. 다시 시도해주세요.')).toBeInTheDocument();
  });
});
