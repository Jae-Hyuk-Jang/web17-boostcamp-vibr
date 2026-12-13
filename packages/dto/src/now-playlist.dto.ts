import { IsArray, IsString, IsNotEmpty } from 'class-validator';
import { MusicResponseDto } from './music.dto';

export class UpdateNowPlaylistReqDto {
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  musicIds: string[];
}

export class GetNowPlaylistResDto {
  musics: MusicResponseDto[];
}

export class UpdateNowPlaylistResDto {
  musicIds: string[];
}
