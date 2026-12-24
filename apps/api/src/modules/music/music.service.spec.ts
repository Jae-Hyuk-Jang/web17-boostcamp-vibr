import { Test, TestingModule } from '@nestjs/testing';
import { MusicProvider, MusicRequestDto } from '@repo/dto';

import { MusicService } from './music.service';
import { MusicRepository } from './music.repository';
import { Music } from './entities/music.entity';

const song = (trackUri: string, extra: Partial<MusicRequestDto> = {}) =>
  ({
    trackUri,
    provider: MusicProvider.ITUNES,
    albumCoverUrl: `https://cover/${trackUri}.jpg`,
    title: `곡 ${trackUri}`,
    artistName: '가수',
    durationMs: 1000,
    ...extra,
  }) as MusicRequestDto;

describe('MusicService.addMusics — 곡 등록', () => {
  let service: MusicService;
  let nextId = 0;
  const repo = {
    findByUniqueKeys: jest.fn(),
    create: jest.fn((dto: MusicRequestDto) => ({ ...dto }) as Music),
    save: jest.fn((musics: Music[]) =>
      Promise.resolve(
        musics.map((music) => ({ ...music, id: `new-${(nextId += 1)}` })),
      ),
    ),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    nextId = 0;
    const module: TestingModule = await Test.createTestingModule({
      providers: [MusicService, { provide: MusicRepository, useValue: repo }],
    }).compile();
    service = module.get(MusicService);
  });

  it('없는 곡은 한 번에 만들고, 있는 곡은 그 곡을 쓰며, 받은 순서대로 돌려준다', async () => {
    repo.findByUniqueKeys.mockResolvedValue([
      { ...song('b'), id: 'saved-b' } as Music,
    ]);

    const result = await service.addMusics([song('a'), song('b'), song('c')]);

    expect(repo.findByUniqueKeys).toHaveBeenCalledTimes(1);
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(repo.save.mock.calls[0]?.[0].map((m: Music) => m.trackUri)).toEqual([
      'a',
      'c',
    ]);
    expect(result.map((m) => [m.trackUri, m.id])).toEqual([
      ['a', 'new-1'],
      ['b', 'saved-b'],
      ['c', 'new-2'],
    ]);
  });

  it('한 요청에 같은 곡이 여러 번 오면 하나만 만들고 같은 id를 준다', async () => {
    repo.findByUniqueKeys.mockResolvedValue([]);

    const result = await service.addMusics([song('a'), song('a')]);

    expect(repo.save.mock.calls[0]?.[0]).toHaveLength(1);
    expect(result.map((m) => m.id)).toEqual(['new-1', 'new-1']);
  });

  it('provider가 다르면 trackUri가 같아도 다른 곡이다', async () => {
    repo.findByUniqueKeys.mockResolvedValue([
      { ...song('x'), id: 'itunes-x' } as Music,
    ]);

    const result = await service.addMusics([
      song('x'),
      song('x', { provider: MusicProvider.YOUTUBE }),
    ]);

    expect(result.map((m) => m.id)).toEqual(['itunes-x', 'new-1']);
  });

  it('id가 있는 곡은 이미 등록된 곡이라 찾거나 만들지 않고 받은 그대로 준다', async () => {
    repo.findByUniqueKeys.mockResolvedValue([]);

    const result = await service.addMusics([song('a', { id: 'known' })]);

    expect(repo.findByUniqueKeys).toHaveBeenCalledWith([]);
    expect(repo.save).not.toHaveBeenCalled();
    expect(result).toEqual([song('a', { id: 'known' })]);
  });
});
