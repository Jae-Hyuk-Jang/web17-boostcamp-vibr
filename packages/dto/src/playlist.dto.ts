import { Type } from 'class-transformer';
import { IsArray, IsOptional, IsString, IsUUID, Length, Matches, ValidateNested } from 'class-validator';
import { MusicRequestDto, MusicResponseDto } from './music.dto';
import { PLAYLIST_TITLE_MAX_LENGTH, PlaylistVisibility } from './playlist.values';

export class CreatePlaylistReqDto {
  @IsOptional()
  @IsString()
  @Matches(/\S/, { message: '제목은 빈 문자열일 수 없습니다.' })
  @Length(1, PLAYLIST_TITLE_MAX_LENGTH)
  title?: string;
}

export class UpdateTitlePlaylistReqDto {
  @IsString()
  @Matches(/\S/, { message: '제목은 빈 문자열일 수 없습니다.' })
  @Length(1, PLAYLIST_TITLE_MAX_LENGTH)
  title: string;
}

export class AddMusicsToPlaylistReqDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MusicRequestDto)
  musics: MusicRequestDto[];
}

export class UpdateMusicsOrderOfPlaylistReqDto {
  @IsArray()
  @IsUUID('7', { each: true })
  musicIds: string[];
}

export class PlaylistResDto {
  id: string;
  title: string;
}

export interface PlaylistBriefResDto {
  id: string;
  title: string;
  tracksCount: number;
  /** @deprecated 화면 호환용. 새 코드는 coverImageUrls를 쓴다 */
  firstAlbumCoverUrl: string;
  /** 커버 규칙으로 고른 이미지 0·1·4개(4개면 2×2로 표시) */
  coverImageUrls: string[];
  visibility: PlaylistVisibility;
}

export class GetAllPlaylistsResDto {
  playlists: PlaylistBriefResDto[];
}

export class GetPlaylistDetailResDto {
  id: string;
  title: string;
  /** 소개 글 */
  description: string | null;
  /** 커버 규칙으로 고른 이미지 0·1·4개(4개면 2×2로 표시) */
  coverImageUrls: string[];
  visibility: PlaylistVisibility;
  musics: MusicResponseDto[];
}

export class AddMusicsToPlaylistResDto {
  addedMusics: MusicResponseDto[];
}
