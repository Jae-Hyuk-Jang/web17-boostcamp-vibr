import { internalClient } from './client';
import type { CreateLikeDto, LikedUserDto, LikeStateResDto } from '@repo/dto';

/** [POST] 좋아요 추가. 반영된 직후의 좋아요 상태를 돌려준다(이미 좋아요한 게시글이면 409) */
export const addLike = async (dto: CreateLikeDto): Promise<LikeStateResDto> => {
  const { data } = await internalClient.post<LikeStateResDto>('/like', dto);
  return data;
};

/** [DELETE] 좋아요 삭제. 반영된 직후의 좋아요 상태를 돌려준다(좋아요한 적이 없거나 이미 취소했으면 404) */
export const removeLike = async (postId: string): Promise<LikeStateResDto> => {
  const { data } = await internalClient.delete<LikeStateResDto>(`/like/${postId}`);
  return data;
};

/** [GET] 좋아요 클릭한 사람들 조회 */
export const getLikedUsers = async (postId: string): Promise<LikedUserDto[]> => {
  const { data } = await internalClient.get<LikedUserDto[]>(`/like/${postId}/users`);
  return data;
};
