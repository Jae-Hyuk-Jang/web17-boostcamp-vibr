import { Controller, Post, Body } from '@nestjs/common';
import { MusicService } from './music.service';
import { CreateMusicsReqDto, MusicResponseDto } from '@repo/dto';

@Controller('music')
export class MusicController {
  constructor(private readonly musicService: MusicService) {}

  /** 곡 여러 개를 한 번에 등록하고, 받은 순서대로 등록된 곡을 돌려준다 */
  @Post()
  async createMusics(
    @Body() { musics }: CreateMusicsReqDto,
  ): Promise<MusicResponseDto[]> {
    return this.musicService.addMusics(musics);
  }
}
