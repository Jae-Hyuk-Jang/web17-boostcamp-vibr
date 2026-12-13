/** 좋아요·취소가 반영된 직후의 상태. 클라이언트는 먼저 고쳐 둔 값을 이 값으로 맞춘다 */
export class LikeStateResDto {
  postId: string;

  /** 요청한 사용자가 이 게시글을 좋아요한 상태인지 */
  isLiked: boolean;

  /** 이 요청이 반영된 직후의 좋아요 수 */
  likeCount: number;
}
