import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { MUSICS_PER_REGISTER_MAX, MusicProvider } from './music.values';

export class MusicBaseDto {
  @IsString()
  @IsNotEmpty()
  trackUri: string;

  @IsEnum(MusicProvider)
  @IsNotEmpty()
  provider: MusicProvider;

  @IsUrl()
  @IsNotEmpty()
  albumCoverUrl: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  artistName: string;

  @IsInt()
  @Min(0)
  durationMs: number;
}

export class MusicRequestDto extends MusicBaseDto {
  @IsOptional()
  @IsUUID()
  id?: string;
}

export class MusicResponseDto extends MusicBaseDto {
  id: string;
}

export class CreateMusicReqDto extends MusicBaseDto {}

/**
 * [POST] /music. 곡 여러 개를 한 번에 등록한다. 응답은 받은 순서대로의 MusicResponseDto[]이고,
 * 이미 있는 곡(provider와 trackUri가 같은 곡)은 새로 만들지 않고 그 곡을 돌려준다.
 */
export class CreateMusicsReqDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MUSICS_PER_REGISTER_MAX)
  @ValidateNested({ each: true })
  @Type(() => CreateMusicReqDto)
  musics: CreateMusicReqDto[];
}
