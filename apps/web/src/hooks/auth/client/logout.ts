import { usePlayerStore, useModalStore } from '@/stores';
import { clearGuestQueueSession } from '@/hooks';
import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { removeStorage } from '@/utils/storage';

export async function performLogout() {
  // 1) 토큰 지우기(토큰은 sessionStorage에만 있어 서버에 알릴 것이 없다)
  removeStorage('session', APP_ACCESS_TOKEN_STORAGE_KEY);

  // 2) FE 상태 초기화
  usePlayerStore.getState().clearQueue();
  useModalStore.getState().closeModal();
  clearGuestQueueSession();

  // 3) 화면 갱신(인증 상태 반영)
  window.location.assign('/');
}
