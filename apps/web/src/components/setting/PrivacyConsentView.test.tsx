import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';
import { ConsentType } from '@repo/dto/values';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import PrivacyConsentView from './PrivacyConsentView';

jest.mock('@/services/api/internal/privacy', () => ({
  getRecentConsents: jest.fn(),
  updatePrivacyConsent: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn(), success: jest.fn() },
}));

const api = jest.requireMock('@/services/api/internal/privacy') as { getRecentConsents: jest.Mock; updatePrivacyConsent: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock; success: jest.Mock } };

const consents = (terms: boolean, privacy: boolean) => ({
  items: [
    { type: ConsentType.PRIVACY_POLICY, agreed: privacy },
    { type: ConsentType.TERMS_OF_SERVICE, agreed: terms },
  ],
});

const renderView = (queryClient: QueryClient = createTestQueryClient()) =>
  render(<PrivacyConsentView />, { wrapper: createQueryClientWrapper(queryClient) });
const submitButton = () => screen.getByRole('button', { name: '동의 변경하기' });

describe('PrivacyConsentView — 설정의 약관 화면', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('받아 온 동의 내역을 기준으로 삼아, 바꾼 것이 없으면 저장 버튼을 꺼 둔다', async () => {
    api.getRecentConsents.mockResolvedValue(consents(true, false));

    renderView();

    expect(await screen.findByText('서비스 이용 약관 확인 및 철회')).toBeInTheDocument();
    expect(submitButton()).toBeDisabled();
  });

  it('동의를 바꿔 저장하면 두 약관의 값을 보내고, 저장한 값이 새 기준이 되어 저장 버튼이 다시 꺼진다', async () => {
    api.getRecentConsents.mockResolvedValue(consents(true, false));
    api.updatePrivacyConsent.mockResolvedValue(undefined);
    renderView();
    await screen.findByText('서비스 이용 약관 확인 및 철회');

    fireEvent.click(screen.getByText('[선택] 개인정보 수집 및 이용'));
    expect(submitButton()).toBeEnabled();
    // 저장한 뒤 서버에서 다시 받는 값
    api.getRecentConsents.mockResolvedValue(consents(true, true));
    fireEvent.click(submitButton());

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('동의 여부가 업데이트 되었습니다.'));
    expect(api.updatePrivacyConsent).toHaveBeenCalledWith({
      items: [
        { type: ConsentType.TERMS_OF_SERVICE, agreed: true },
        { type: ConsentType.PRIVACY_POLICY, agreed: true },
      ],
    });
    await waitFor(() => expect(submitButton()).toBeDisabled());
  });

  it('저장이 실패하면 한 번 알리고, 바꾼 값과 켜진 저장 버튼을 그대로 둔다', async () => {
    api.getRecentConsents.mockResolvedValue(consents(true, false));
    api.updatePrivacyConsent.mockRejectedValue(new Error('network'));
    renderView();
    await screen.findByText('서비스 이용 약관 확인 및 철회');

    fireEvent.click(screen.getByText('[선택] 개인정보 수집 및 이용'));
    fireEvent.click(submitButton());

    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
    expect(toast.error).toHaveBeenCalledWith('동의 실패, 다시 시도해주세요');
    expect(toast.success).not.toHaveBeenCalled();
    expect(submitButton()).toBeEnabled();
  });

  it('동의 내역을 받아 오지 못하면 폼 대신 오류 문구를 보여 주고, 다시 시도하면 폼을 보여 준다', async () => {
    api.getRecentConsents.mockRejectedValueOnce(new Error('network'));
    renderView();

    expect(await screen.findByText('동의 정보를 불러오는 데 실패했습니다.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '동의 변경하기' })).not.toBeInTheDocument();

    api.getRecentConsents.mockResolvedValue(consents(true, true));
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));

    expect(await screen.findByText('서비스 이용 약관 확인 및 철회')).toBeInTheDocument();
    expect(submitButton()).toBeDisabled();
  });
});
