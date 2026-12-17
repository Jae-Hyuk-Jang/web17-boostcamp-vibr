import { IsJSON, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { MusicResponseDto } from './music.dto';
import { PLAYLIST_DESCRIPTION_MAX_LENGTH } from './playlist.values';
import { UserDto } from './user.dto';

export class CreatePostMultipartDto {
  // 게시글 본문은 플레이리스트 소개 글로 저장된다
  @IsOptional()
  @IsString()
  @MaxLength(PLAYLIST_DESCRIPTION_MAX_LENGTH, { message: `게시글은 최대 ${PLAYLIST_DESCRIPTION_MAX_LENGTH}자까지 작성할 수 있습니다.` })
  content?: string;

  // musics: MusicRequest[] 를 "문자열"로 받는다 (JSON string)
  @IsString()
  @IsNotEmpty()
  @IsJSON()
  musics: string;
}

export class UpdatePostRequestDto {
  @IsString()
  @MaxLength(PLAYLIST_DESCRIPTION_MAX_LENGTH, { message: `게시글은 최대 ${PLAYLIST_DESCRIPTION_MAX_LENGTH}자까지 작성할 수 있습니다.` })
  content: string;
}

/** 반응 기록(게시글)에 연결된 플레이리스트 요약 */
export interface PostPlaylistDto {
  id: string;
  title: string;
  /** 커버 규칙으로 고른 이미지 0·1·4개(4개면 2×2로 표시) */
  coverImageUrls: string[];
  tracksCount: number;
}

export interface PostResponseDto {
  id: string;
  author: UserDto;
  playlist: PostPlaylistDto;
  /** 화면 호환용: 플레이리스트 커버의 첫 이미지 */
  coverImgUrl: string;
  /** 화면 호환용: 플레이리스트 곡 목록 */
  musics: MusicResponseDto[];
  /** 화면 호환용: 플레이리스트 소개 글 */
  content: string;
  likeCount: number;
  commentCount: number;
  createdAt: string;
  isEdited: boolean;
  isLiked: boolean;
}

export class PostPreviewDto {
  postId: string;
  coverImgUrl: string;
  likeCount: number;
  commentCount: number;
  isMoreThanOneMusic: boolean;
}

export class FindByUserDto {
  posts: PostPreviewDto[];
  hasNext: boolean;
  nextCursor?: string;
}
