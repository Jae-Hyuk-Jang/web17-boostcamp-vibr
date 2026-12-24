import { internalClient } from './client';
import type { CommentDto, CreateCommentDto } from '@repo/dto';

/** [GET] 게시글의 댓글 목록. 쓴 순서대로 */
export const getComments = async (postId: string): Promise<CommentDto[]> => {
  const { data } = await internalClient.get<CommentDto[]>('/comment', { params: { postId } });
  return data;
};

/** [POST] 댓글 생성. 만든 댓글을 작성자 정보와 함께 돌려준다 */
export const createComment = async (dto: CreateCommentDto): Promise<CommentDto> => {
  const { data } = await internalClient.post<CommentDto>('/comment', dto);
  return data;
};
