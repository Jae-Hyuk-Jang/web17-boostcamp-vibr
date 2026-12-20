import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import LoginModal from './LoginModal';
import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { useModalStore, MODAL_TYPES } from '@/stores/useModalStore';
import { createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';
import { clickBackdrop } from '@/test-utils/layerTestUtils';

// 로그인 요청은 services/cache/auth.ts의 useTmpLogin이 보낸다
jest.mock('@/services/api/internal/auth', () => ({
  tmpLogin: jest.fn(),
  authMe: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const { tmpLogin } = jest.requireMock('@/services/api/internal/auth') as { tmpLogin: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

const renderButtons = () => render(<LoginModal />, { wrapper: createQueryClientWrapper() });
const userOneButton = () => screen.getByRole('button', { name: /테스트 사용자 1/ });
const userTwoButton = () => screen.getByRole('button', { name: /테스트 사용자 2/ });

describe('LoginModal — 배경 클릭/닫기 버튼 특성화 테스트 (#66)', () => {
  beforeEach(() => {
    useModalStore.setState({ isOpen: true, modalType: MODAL_TYPES.LOGIN, modalProps: {} });
  });

  it('배경을 클릭하면 모달이 닫힌다', () => {
    render(<LoginModal />, { wrapper: createQueryClientWrapper() });

    clickBackdrop();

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

  it.each([
    // 로그인한 채로 토큰이 만료되면 services/api/internal/client.ts가 이 코드로 연다
    ['session_expired', '로그인이 만료됐어요. 다시 로그인해주세요.'],
    // google_error_로 시작해도 따로 적어 둔 문구가 먼저다
    ['google_error_access_denied', 'Google 로그인 권한이 거부되었어요.'],
    ['google_error_server_error', 'Google 로그인에 실패했어요.'],
    ['unknown_code', '로그인에 실패했어요. 잠시 후 다시 시도해주세요.'],
  ])('오류 코드 %s는 "%s"로 보여 준다', (authError, message) => {
    useModalStore.getState().openModal(MODAL_TYPES.LOGIN, { authError });

    render(<LoginModal />, { wrapper: createQueryClientWrapper() });

    expect(screen.getByText(message)).toBeInTheDocument();
  });
});

describe('LoginModal — 개발용 임시 로그인', () => {
  let consoleError: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
    // jsdom은 화면 이동(location.assign)을 구현하지 않아 오류를 찍는다. 이 테스트는 이동 전까지만 본다
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it('누른 사용자로 로그인해 받은 토큰을 저장하고, 화면이 다시 열릴 때까지 버튼을 잠근다', async () => {
    tmpLogin.mockResolvedValue('token-1');
    renderButtons();

    fireEvent.click(userOneButton());

    await waitFor(() => expect(sessionStorage.getItem(APP_ACCESS_TOKEN_STORAGE_KEY)).toBe('token-1'));
    expect(tmpLogin).toHaveBeenCalledTimes(1);
    expect(tmpLogin).toHaveBeenCalledWith('019be163-4b37-76ad-aeb3-6986a3489de6');
    expect(userTwoButton()).toBeDisabled();
  });

  it('요청이 진행 중이면 두 버튼이 모두 꺼져, 다시 눌러도 한 번만 보낸다', async () => {
    tmpLogin.mockReturnValue(new Promise(() => undefined));
    renderButtons();

    fireEvent.click(userOneButton());
    await waitFor(() => expect(userTwoButton()).toBeDisabled());
    fireEvent.click(userTwoButton());

    expect(tmpLogin).toHaveBeenCalledTimes(1);
  });

  it('실패하면 한 번 알리고, 토큰을 저장하지 않으며 다시 누를 수 있다', async () => {
    tmpLogin.mockRejectedValue(new Error('fail'));
    renderButtons();

    fireEvent.click(userOneButton());

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('임시 로그인에 실패했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(APP_ACCESS_TOKEN_STORAGE_KEY)).toBeNull();
    await waitFor(() => expect(userOneButton()).toBeEnabled());
  });
});
