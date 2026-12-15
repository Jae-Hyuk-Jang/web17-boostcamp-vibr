import { internalClient } from './client';
import type { CreateCommentDto, GetCommentsResDto } from '@repo/dto';

type CreateCommentRes = { message: string; id: string };

/** [GET] 작성된 댓글 목록 조회 */
export const getComments = async (postId: string): Promise<GetCommentsResDto> => {
  const { data } = await internalClient.get<GetCommentsResDto>('/comment', { params: { postId } });
  return data;
};

/** [POST] 댓글 생성  */
export const createComment = async (dto: CreateCommentDto): Promise<CreateCommentRes> => {
  const { data } = await internalClient.post<CreateCommentRes>('/comment', dto);
  return data;
};
