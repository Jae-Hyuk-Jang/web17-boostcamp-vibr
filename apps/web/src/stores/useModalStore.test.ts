import { act, renderHook } from '@testing-library/react';
import { MODAL_TYPES, useModalProps, useModalStore } from './useModalStore';

describe('useModalStore — 모달 종류별로 넘긴 값을 타입에 맞게 읽는다', () => {
  beforeEach(() => {
    useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
  });

  it('모달을 열면 종류와 넘긴 값을 기억하고, 닫으면 비운다', () => {
    act(() => useModalStore.getState().openModal(MODAL_TYPES.POST_DETAIL, { postId: 'post-1' }));
    expect(useModalStore.getState()).toMatchObject({ isOpen: true, modalType: MODAL_TYPES.POST_DETAIL, modalProps: { postId: 'post-1' } });

    act(() => useModalStore.getState().closeModal());
    expect(useModalStore.getState()).toMatchObject({ isOpen: false, modalType: null, modalProps: {} });
  });

  it('넘길 값이 없는 모달은 값 없이 열 수 있다', () => {
    act(() => useModalStore.getState().openModal(MODAL_TYPES.LOGIN));

    expect(useModalStore.getState()).toMatchObject({ isOpen: true, modalType: MODAL_TYPES.LOGIN, modalProps: {} });
  });

  it('useModalProps는 그 모달이 열려 있을 때만 넘긴 값을 주고, 닫혀 있으면 null을 준다', () => {
    const { result } = renderHook(() => useModalProps(MODAL_TYPES.POST_DETAIL));
    expect(result.current).toBeNull();

    act(() => useModalStore.getState().openModal(MODAL_TYPES.POST_DETAIL, { postId: 'post-1', initialIsEditing: true }));
    expect(result.current).toEqual({ postId: 'post-1', initialIsEditing: true });

    act(() => useModalStore.getState().closeModal());
    expect(result.current).toBeNull();
  });

  it('다른 모달이 열려 있으면 그 모달의 값을 내 것으로 읽지 않는다', () => {
    const { result } = renderHook(() => ({
      postDetail: useModalProps(MODAL_TYPES.POST_DETAIL),
      playlistDetail: useModalProps(MODAL_TYPES.PLAYLIST_DETAIL),
    }));

    act(() => useModalStore.getState().openModal(MODAL_TYPES.PLAYLIST_DETAIL, { playlistId: 'pl-1' }));

    expect(result.current.playlistDetail).toEqual({ playlistId: 'pl-1' });
    expect(result.current.postDetail).toBeNull();
  });
});
