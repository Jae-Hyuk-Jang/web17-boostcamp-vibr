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

/** 팔로우·취소가 반영된 직후의 상태. 클라이언트는 먼저 고쳐 둔 프로필의 값을 이 값으로 맞춘다 */
export class FollowStateResDto {
  /** 팔로우하거나 취소한 상대 */
  userId: string;

  /** 요청한 사용자가 상대를 팔로우한 상태인지 */
  isFollowing: boolean;

  /** 상대의 팔로워 수 */
  followerCount: number;

  /** 요청한 사용자의 팔로잉 수 */
  myFollowingCount: number;
}

export interface UserWithFollowStatusDto extends UserDto {
  isFollowing: boolean;
}
