import { MODAL_Z_INDEX, NAV_Z_INDEX, NOTI_OVERLAY_Z_INDEX, PANEL_Z_INDEX, TOAST_Z_INDEX } from './modal';

describe('화면 층(z-index)', () => {
  it('아래에서 위로 알림 화면 < 하단 내비 < 모바일 패널 < 모달 < 토스트 순서다', () => {
    const levels = [NOTI_OVERLAY_Z_INDEX, NAV_Z_INDEX, PANEL_Z_INDEX, MODAL_Z_INDEX, TOAST_Z_INDEX];

    expect([...levels].sort((a, b) => a - b)).toEqual(levels);
    expect(new Set(levels).size).toBe(levels.length);
  });
});
