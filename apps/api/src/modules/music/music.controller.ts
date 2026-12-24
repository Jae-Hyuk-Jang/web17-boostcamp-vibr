import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { AuthGuard } from 'src/common/guards/auth.guard';
import { MusicService } from './music.service';
import { CreateMusicsReqDto, MusicResponseDto } from '@repo/dto';

@Controller('music')
export class MusicController {
  constructor(private readonly musicService: MusicService) {}

  /**
   * 곡 여러 개를 한 번에 등록하고, 받은 순서대로 등록된 곡을 돌려준다.
   * 로그인해야 한다. 곡은 보관함, 글, 서버에 저장하는 재생 큐에 넣을 때만 필요하고, 셋 다 로그인해야 하는 일이다
   */
  @Post()
  @UseGuards(AuthGuard)
  async createMusics(
    @Body() { musics }: CreateMusicsReqDto,
  ): Promise<MusicResponseDto[]> {
    return this.musicService.addMusics(musics);
  }
}
