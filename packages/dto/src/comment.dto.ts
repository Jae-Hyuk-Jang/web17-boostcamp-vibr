import { IsNotEmpty, IsString, MaxLength, IsUUID } from 'class-validator';
import { UserDto } from './user.dto';

export class CreateCommentDto {
  @IsNotEmpty()
  @IsUUID('all', { message: '유효한 Post ID가 아닙니다.' })
  postId: string;

  @IsNotEmpty()
  @IsString()
  @MaxLength(2300, { message: '댓글은 최대 2300자까지 작성할 수 있습니다.' })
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
  @MaxLength(2300, { message: '댓글은 최대 2300자까지 작성할 수 있습니다.' })
  content: string;
}

interface CommentItem {
  id: string;
  content: string;
  createdAt: string;
  author: UserDto;
}

export class GetCommentsResDto {
  comments: CommentItem[];
}
