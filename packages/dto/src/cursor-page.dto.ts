/**
 * 커서로 이어 받는 목록의 한 페이지. 목록 응답은 모두 이 모양이다(피드 선반, 팔로우 목록, 사용자 검색, 사용자의 게시글).
 * 다음 페이지는 nextCursor를 cursor로 보내 받는다. nextCursor가 없으면 마지막 페이지다.
 */
export interface CursorPageDto<TItem> {
  items: TItem[];
  nextCursor?: string;
}
