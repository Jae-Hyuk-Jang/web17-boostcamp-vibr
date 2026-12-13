import { IsString, MaxLength, Length } from 'class-validator';

export interface UserDto {
  id: string;
  nickname: string;
  profileImgUrl: string | null;
}

export class UpdateProfileDto {
  @IsString()
  @Length(2, 12)
  nickname: string;

  @IsString()
  @MaxLength(255)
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
