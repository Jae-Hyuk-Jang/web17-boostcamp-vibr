import { Injectable } from '@nestjs/common';
import { MusicRequestDto, MusicResponseDto } from '@repo/dto';
import { MusicRepository } from './music.repository';
import { Music } from './entities/music.entity';

/** 같은 곡인지 가리는 키. provider와 trackUri가 같으면 같은 곡이다 */
const keyOf = (music: Pick<Music, 'provider' | 'trackUri'>) =>
  `${music.provider}\n${music.trackUri}`;

@Injectable()
export class MusicService {
  constructor(private readonly musicRepository: MusicRepository) {}

  /**
   * 곡들을 등록하고 받은 순서대로 돌려준다. id가 있는 곡은 이미 등록된 곡이라 받은 그대로 두고,
   * 나머지는 같은 곡이 있으면 그 곡을, 없으면 새로 만든 곡을 준다. 찾기와 만들기는 곡 수와 상관없이
   * 한 번씩이고, 한 요청에 같은 곡이 여러 번 와도 하나만 만든다.
   */
  async addMusics(musics: MusicRequestDto[]): Promise<MusicResponseDto[]> {
    const unregistered = musics.filter((music) => !music.id);
    const saved = new Map(
      (await this.musicRepository.findByUniqueKeys(unregistered)).map(
        (music) => [keyOf(music), music],
      ),
    );

    const toCreate = new Map<string, Music>();
    for (const music of unregistered) {
      const key = keyOf(music);
      if (!saved.has(key))
        toCreate.set(key, this.musicRepository.create(music));
    }
    if (toCreate.size > 0) {
      const created = await this.musicRepository.save([...toCreate.values()]);
      for (const music of created) saved.set(keyOf(music), music);
    }

    return musics.map((music) =>
      music.id
        ? { ...music, id: music.id }
        : this.toResDto(saved.get(keyOf(music))!),
    );
  }

  private toResDto(music: Music): MusicResponseDto {
    return {
      id: music.id,
      trackUri: music.trackUri,
      provider: music.provider,
      albumCoverUrl: music.albumCoverUrl,
      title: music.title,
      artistName: music.artistName,
      durationMs: music.durationMs,
    };
  }
}
