import { IsNotEmpty, IsString, MaxLength, IsUUID } from 'class-validator';
import { COMMENT_MAX_LENGTH } from './comment.values';
import { UserDto } from './user.dto';

export class CreateCommentDto {
  @IsNotEmpty()
  @IsUUID('all', { message: '유효한 Post ID가 아닙니다.' })
  postId: string;

  @IsNotEmpty()
  @IsString()
  @MaxLength(COMMENT_MAX_LENGTH, { message: `댓글은 최대 ${COMMENT_MAX_LENGTH}자까지 작성할 수 있습니다.` })
  content: string;
}

export class GetCommentsReqDto {
  @IsNotEmpty()
  @IsUUID('all', { message: '유효한 Post ID가 아닙니다.' })
  postId: string;
}

export class UpdateCommentDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(COMMENT_MAX_LENGTH, { message: `댓글은 최대 ${COMMENT_MAX_LENGTH}자까지 작성할 수 있습니다.` })
  content: string;
}

/** 댓글 작성 응답. 웹은 임시 댓글의 id를 이 id로 바꾼다 */
export interface CreateCommentResDto {
  message: string;
  id: string;
}

/** 댓글 하나 */
export interface CommentDto {
  id: string;
  content: string;
  createdAt: string;
  author: UserDto;
}

export class GetCommentsResDto {
  comments: CommentDto[];
}
