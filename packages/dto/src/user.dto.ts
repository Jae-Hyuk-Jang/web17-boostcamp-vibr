import { IsString, MaxLength, Length } from 'class-validator';
import { BIO_MAX_LENGTH, NICKNAME_MAX_LENGTH, NICKNAME_MIN_LENGTH } from './user.values';

export interface UserDto {
  id: string;
  nickname: string;
  profileImgUrl: string | null;
}

export class UpdateProfileDto {
  @IsString()
  @Length(NICKNAME_MIN_LENGTH, NICKNAME_MAX_LENGTH)
  nickname: string;

  @IsString()
  @MaxLength(BIO_MAX_LENGTH)
  bio: string;
}

export interface GetUserDto {
  id: string;
  nickname: string;
  profileImgUrl: string | null;
  bio: string;
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
}

export interface SearchUserDto {
  id: string;
  nickname: string;
  profileImgUrl: string | null;
  isFollowing: boolean;
}

export class SearchUsersResDto {
  users: SearchUserDto[];
  hasNext: boolean;
  nextCursor?: string;
}
