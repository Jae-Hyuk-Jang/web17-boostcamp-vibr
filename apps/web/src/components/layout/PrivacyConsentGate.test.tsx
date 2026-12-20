import { act, render, waitFor } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';
import { ConsentType } from '@repo/dto/values';
import { MODAL_TYPES, useModalStore } from '@/stores';
import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import PrivacyConsentGate from './PrivacyConsentGate';

jest.mock('@/services/api/internal/privacy', () => ({
  getRecentConsents: jest.fn(),
  updatePrivacyConsent: jest.fn(),
}));

const { getRecentConsents } = jest.requireMock('@/services/api/internal/privacy') as { getRecentConsents: jest.Mock };

const renderGate = (queryClient: QueryClient) => render(<PrivacyConsentGate />, { wrapper: createQueryClientWrapper(queryClient) });
const openedModal = () => useModalStore.getState().modalType;
/** 조회 응답이 화면에 반영될 시간을 준다(모달이 열리지 않는 것을 확인할 때) */
const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 20)));

describe('PrivacyConsentGate — 약관에 답한 적이 없는 로그인 사용자에게 동의 모달을 한 번 연다', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
    queryClient = createTestQueryClient();
  });

  it('로그인했고 동의 내역이 없으면 약관 동의 모달을 연다', async () => {
    seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true });
    getRecentConsents.mockResolvedValue({ items: [] });

    renderGate(queryClient);

    await waitFor(() => expect(openedModal()).toBe(MODAL_TYPES.PRIVACY_CONCENT));
  });

  it('동의 내역이 있으면(거부한 내역이어도) 열지 않는다', async () => {
    seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true });
    getRecentConsents.mockResolvedValue({ items: [{ type: ConsentType.TERMS_OF_SERVICE, agreed: false }] });

    renderGate(queryClient);
    await waitFor(() => expect(getRecentConsents).toHaveBeenCalledTimes(1));
    await settle();

    expect(openedModal()).toBeNull();
  });

  it('로그인하지 않았으면 동의 내역을 받아 오지 않는다', async () => {
    seedAuthMe(queryClient, { userId: null, isAuthenticated: false });

    renderGate(queryClient);
    await settle();

    expect(getRecentConsents).not.toHaveBeenCalled();
    expect(openedModal()).toBeNull();
  });

  it('동의 내역을 받아 오지 못하면 열지 않는다', async () => {
    seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true });
    getRecentConsents.mockRejectedValue(new Error('network'));

    renderGate(queryClient);
    await waitFor(() => expect(getRecentConsents).toHaveBeenCalledTimes(1));
    await settle();

    expect(openedModal()).toBeNull();
  });

  it('사용자가 모달을 닫은 뒤에는 캐시가 비워져 동의 내역을 처음부터 다시 받아 와도 다시 열지 않는다', async () => {
    seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true });
    getRecentConsents.mockResolvedValue({ items: [] });
    renderGate(queryClient);
    await waitFor(() => expect(openedModal()).toBe(MODAL_TYPES.PRIVACY_CONCENT));

    act(() => useModalStore.getState().closeModal());
    // 같은 내용을 다시 받기만 하면 값이 그대로라 확인이 되지 않는다. 캐시를 비우고, 받는 동안 값이 없는 상태를 거치게 한다
    let resolveSecond: (res: { items: never[] }) => void = () => undefined;
    getRecentConsents.mockReturnValueOnce(new Promise((resolve) => (resolveSecond = resolve)));
    act(() => void queryClient.resetQueries());
    await waitFor(() => expect(getRecentConsents).toHaveBeenCalledTimes(2));
    await settle();
    await act(async () => resolveSecond({ items: [] }));
    await settle();

    expect(openedModal()).toBeNull();
  });
});
