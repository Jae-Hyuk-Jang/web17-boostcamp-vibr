import { IsUUID, IsNotEmpty } from 'class-validator';
import { UserDto } from './user.dto';

export class CreateFollowDto {
  @IsNotEmpty()
  @IsUUID('all', { message: '유효한 Post ID가 아닙니다.' })
  otherUserId: string;
}

export class DeleteFollowDto {
  @IsNotEmpty()
  @IsUUID('all', { message: '유효한 Post ID가 아닙니다.' })
  otherUserId: string;
}

export interface UserWithFollowStatusDto extends UserDto {
  isFollowing: boolean;
}

export class GetUserFollowDto {
  users: UserWithFollowStatusDto[];
  hasNext: boolean;
  nextCursor?: string;
}
