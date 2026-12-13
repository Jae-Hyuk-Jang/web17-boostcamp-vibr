import { create } from 'zustand';

interface NotiOverlayState {
  isOpen: boolean;
}

interface NotiOverlayActions {
  open: () => void;
  close: () => void;
}

type NotiOverlayStore = NotiOverlayState & NotiOverlayActions;

/**
 * 모바일 알림 오버레이가 열려 있는지. 여는 버튼(Header)과 오버레이(MobileNotiOverlay)가
 * 서로 다른 곳에 있어 스토어에 둔다. 뒤로가기·Escape로 닫는 처리는 오버레이가 맡는다.
 */
export const useNotiOverlayStore = create<NotiOverlayStore>((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
}));
