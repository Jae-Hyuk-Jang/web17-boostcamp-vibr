import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ConsentType } from '@repo/dto/values';

import PrivacyConsentModal from './PrivacyConsentModal';
import { useModalStore, MODAL_TYPES } from '@/stores/useModalStore';
import { createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';
import { clickBackdrop } from '@/test-utils/layerTestUtils';

jest.mock('@/services/api/internal/privacy', () => ({
  getRecentConsents: jest.fn(),
  updatePrivacyConsent: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn(), success: jest.fn() },
}));

const { updatePrivacyConsent } = jest.requireMock('@/services/api/internal/privacy') as { updatePrivacyConsent: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock; success: jest.Mock } };

const renderModal = () => render(<PrivacyConsentModal />, { wrapper: createQueryClientWrapper() });

describe('PrivacyConsentModal — 배경 클릭/닫기 버튼 특성화 테스트 (#66)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useModalStore.setState({ isOpen: true, modalType: MODAL_TYPES.PRIVACY_CONCENT, modalProps: {} });
  });

  it('배경을 클릭해도 모달이 닫히지 않는다', () => {
    renderModal();

    clickBackdrop();

    expect(useModalStore.getState().isOpen).toBe(true);
  });

  it('닫기 버튼을 클릭하면 모달이 닫힌다', () => {
    renderModal();

    fireEvent.click(screen.getAllByRole('button')[0]!);

    expect(useModalStore.getState().isOpen).toBe(false);
  });

  it('전체 동의하고 제출하면 두 약관의 동의를 저장하고 모달을 닫는다', async () => {
    updatePrivacyConsent.mockResolvedValue(undefined);
    renderModal();

    fireEvent.click(screen.getByText('약관 전체 동의'));
    fireEvent.click(screen.getByRole('button', { name: '동의하고 시작하기' }));

    await waitFor(() => expect(useModalStore.getState().isOpen).toBe(false));
    expect(updatePrivacyConsent).toHaveBeenCalledWith({
      items: [
        { type: ConsentType.TERMS_OF_SERVICE, agreed: true },
        { type: ConsentType.PRIVACY_POLICY, agreed: true },
      ],
    });
    expect(toast.success).toHaveBeenCalledWith('동의 여부가 업데이트 되었습니다.');
  });

  it('약관마다 이름이 붙은 체크박스이고, 둘 다 켜져 있을 때만 전체 동의가 켜진다', () => {
    renderModal();
    const all = () => screen.getByRole('checkbox', { name: '약관 전체 동의' });
    const terms = () => screen.getByRole('checkbox', { name: '[선택] 이용약관 동의' });
    const privacy = () => screen.getByRole('checkbox', { name: '[선택] 개인정보 수집 및 이용' });

    fireEvent.click(terms());
    expect(terms()).toBeChecked();
    expect(all()).not.toBeChecked();

    fireEvent.click(privacy());
    expect(all()).toBeChecked();

    fireEvent.click(all());
    expect(terms()).not.toBeChecked();
    expect(privacy()).not.toBeChecked();
  });

  it('저장이 실패하면 한 번 알리고 모달을 열어 둔다', async () => {
    updatePrivacyConsent.mockRejectedValue(new Error('network'));
    renderModal();

    fireEvent.click(screen.getByText('약관 전체 동의'));
    fireEvent.click(screen.getByRole('button', { name: '동의하고 시작하기' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
    expect(toast.error).toHaveBeenCalledWith('동의 실패, 다시 시도해주세요');
    expect(useModalStore.getState().isOpen).toBe(true);
  });
});
