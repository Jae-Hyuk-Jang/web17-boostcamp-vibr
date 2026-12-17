import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { TmpLoginButton } from './TmpLoginButton';
import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

// 로그인 요청은 queries/auth.ts의 useTmpLogin이 보낸다
jest.mock('@/api/internal/auth', () => ({
  tmpLogin: jest.fn(),
  authMe: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const { tmpLogin } = jest.requireMock('@/api/internal/auth') as { tmpLogin: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

const renderButtons = () => render(<TmpLoginButton />, { wrapper: createQueryClientWrapper() });
const userOneButton = () => screen.getByRole('button', { name: /테스트 사용자 1/ });
const userTwoButton = () => screen.getByRole('button', { name: /테스트 사용자 2/ });

describe('TmpLoginButton — 개발용 임시 로그인', () => {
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
