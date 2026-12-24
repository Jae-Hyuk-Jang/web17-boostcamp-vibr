import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { MODAL_TYPES, useModalStore } from '@/stores/useModalStore';

import ModalContainer from './ModalContainer';

jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: jest.fn() }) }));

let shouldLoginThrow = true;
jest.mock('./LoginModal', () => ({
  __esModule: true,
  default: () => {
    if (shouldLoginThrow) throw new Error('로그인 모달 오류');
    return <div>로그인 모달</div>;
  },
}));
jest.mock('./LikedUsersModal', () => ({ __esModule: true, default: () => <div>좋아요한 사람</div> }));

describe('ModalContainer — 모달 안에서 난 오류', () => {
  beforeEach(() => {
    shouldLoginThrow = true;
    jest.spyOn(console, 'error').mockImplementation(() => undefined); // React가 잡은 오류를 찍는다
    act(() => useModalStore.getState().closeModal());
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('앱 전체가 아니라 모달 틀 안에 오류 화면을 그리고, 닫을 수 있다', async () => {
    render(<ModalContainer />);

    act(() => useModalStore.getState().openModal(MODAL_TYPES.LOGIN));

    const dialog = await screen.findByRole('dialog', { name: '오류' });
    expect(within(dialog).getByText('로그인 모달 오류')).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('다른 모달을 열면 오류 상태를 비우고 그 모달을 그린다', async () => {
    render(<ModalContainer />);
    act(() => useModalStore.getState().openModal(MODAL_TYPES.LOGIN));
    await screen.findByRole('dialog', { name: '오류' });

    act(() => useModalStore.getState().openModal(MODAL_TYPES.LIKED_USERS, { postId: 'post-1' }));

    expect(await screen.findByText('좋아요한 사람')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: '오류' })).not.toBeInTheDocument();
  });

  it('다시 시도하면 모달을 다시 그린다', async () => {
    render(<ModalContainer />);
    act(() => useModalStore.getState().openModal(MODAL_TYPES.LOGIN));

    const retry = await screen.findByRole('button', { name: '다시 시도' });
    shouldLoginThrow = false;
    fireEvent.click(retry);

    expect(screen.getByText('로그인 모달')).toBeInTheDocument();
  });
});
