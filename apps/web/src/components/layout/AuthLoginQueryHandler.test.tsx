import { render } from '@testing-library/react';
import AuthLoginQueryHandler from './AuthLoginQueryHandler';
import { MODAL_TYPES, useModalStore } from '@/stores/useModalStore';

const mockReplace = jest.fn();
let mockQuery = '';
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(mockQuery),
}));

describe('AuthLoginQueryHandler — 로그인에서 돌아온 주소 처리', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockQuery = '';
    useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
  });

  it('구글 로그인이 실패해 돌아오면 이유와 함께 로그인 모달을 열고, 주소에서 오류를 지운다', () => {
    mockQuery = 'login=1&authError=state_mismatch';

    render(<AuthLoginQueryHandler />);

    expect(useModalStore.getState()).toMatchObject({
      isOpen: true,
      modalType: MODAL_TYPES.LOGIN,
      modalProps: { authError: 'state_mismatch' },
    });
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('로그인과 관계없는 주소에서는 아무것도 하지 않는다', () => {
    render(<AuthLoginQueryHandler />);

    expect(useModalStore.getState().isOpen).toBe(false);
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
