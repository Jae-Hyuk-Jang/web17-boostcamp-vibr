import { create } from 'zustand';
import type { MusicResponseDto as Music } from '@repo/dto';

export const MODAL_TYPES = {
  WRITE: 'WRITE',
  LOGIN: 'LOGIN',
  POST_DETAIL: 'POST_DETAIL',
  LIKED_USERS: 'LIKED_USERS',
  FOLLOWER_USER: 'FOLLOWER_USER',
  FOLLOWING_USER: 'FOLLOWING_USER',
  PLAYLIST_DETAIL: 'PLAYLIST_DETAIL',
  PLAYLIST_PICKER: 'PLAYLIST_PICKER',
  PRIVACY_CONCENT: 'PRIVACY_CONCENT',
} as const;

/** 열 수 있는 모달 종류 */
export type OpenModalType = (typeof MODAL_TYPES)[keyof typeof MODAL_TYPES];
export type ModalType = OpenModalType | null;

/**
 * 모달 종류별로, 열 때 넘기는 값. 서버 데이터는 id만 넘기고 모달이 그 id로 쿼리 캐시를 읽는다.
 * 객체를 넘기면 캐시와 따로 노는 복사본이 되어, 다른 곳에서 고친 값이 모달에 보이지 않는다.
 * 곡 목록(initialMusics, musics)은 캐시에 없는 입력값이라 그대로 넘긴다.
 */
export type ModalPropsByType = {
  WRITE: { initialMusics?: Music[] };
  LOGIN: { authError?: string };
  POST_DETAIL: { postId: string; initialIsEditing?: boolean };
  LIKED_USERS: { postId: string };
  FOLLOWER_USER: { profileUserId: string };
  FOLLOWING_USER: { profileUserId: string };
  PLAYLIST_DETAIL: { playlistId: string };
  PLAYLIST_PICKER: { musics: Music[] };
  PRIVACY_CONCENT: Record<string, never>;
};

/** 꼭 넘겨야 하는 값이 있는 모달은 props를 빠뜨릴 수 없고, 없는 모달은 생략할 수 있다 */
type OpenModalArgs<T extends OpenModalType> =
  Record<string, never> extends ModalPropsByType[T] ? [props?: ModalPropsByType[T]] : [props: ModalPropsByType[T]];

interface ModalState {
  modalType: ModalType;
  isOpen: boolean;
  /** 열린 모달에 넘긴 값. 모달 종류에 맞는 타입으로 읽으려면 useModalProps를 쓴다 */
  modalProps: ModalPropsByType[OpenModalType];
}

interface ModalActions {
  openModal: <T extends OpenModalType>(type: T, ...args: OpenModalArgs<T>) => void;
  closeModal: () => void;
}

type ModalStore = ModalState & ModalActions;

export const useModalStore = create<ModalStore>((set) => ({
  modalType: null,
  isOpen: false,
  modalProps: {},
  openModal: (type, ...[props]) => set({ isOpen: true, modalType: type, modalProps: props ?? {} }),
  closeModal: () => set({ isOpen: false, modalType: null, modalProps: {} }),
}));

/**
 * type 모달이 열려 있을 때만 그 모달에 넘긴 값을 준다(다른 모달이 열려 있거나 닫혀 있으면 null).
 * 값의 타입은 openModal이 종류에 맞는 값만 받으므로 보장된다.
 */
export const useModalProps = <T extends OpenModalType>(type: T): ModalPropsByType[T] | null =>
  useModalStore((s) => (s.isOpen && s.modalType === type ? (s.modalProps as ModalPropsByType[T]) : null));
