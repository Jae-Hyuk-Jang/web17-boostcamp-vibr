// 화면 위에 뜨는 것의 층(z-index). 아래에서 위로 쌓으며, 숫자는 여기서만 정하고 쓰는 곳은 style={{ zIndex }}로 준다.
// - 모바일 알림 화면: 하단 내비 아래. 알림을 보면서도 내비로 다른 화면에 갈 수 있다
// - 하단 내비
// - 모바일 패널(검색 시트, 풀 플레이어): 내비를 덮는다
// - 모달과 확인창: 패널에서 연 모달(검색 결과의 보관함 저장, 풀 플레이어의 추천 글 작성)이 패널에 가려지지 않는다
// - 토스트: 맨 위. 모달 안에서 한 일이 실패한 것도 보여야 한다
export const NOTI_OVERLAY_Z_INDEX = 9999;
export const NAV_Z_INDEX = 10000;
export const PANEL_Z_INDEX = 10001;
export const MODAL_Z_INDEX = 10002;
export const TOAST_Z_INDEX = 10003;
