import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { In } from 'typeorm';
import { NotiRelatedType, NotiThumbnailShapeType, NotiType } from '@repo/dto';

import { NotiService } from './noti.service';
import { Noti } from './entities/noti.entity';
import { Post } from '../post/entities/post.entity';

const actor = {
  id: 'actor',
  nickname: '보낸 사람',
  profileImgUrl: 'actor.png',
};

const noti = (id: string, type: NotiType, relatedId: string | null) =>
  ({
    id,
    type,
    relatedId,
    actor,
    isRead: false,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  }) as unknown as Noti;

/** 표지를 직접 고르지 않은, 곡 하나짜리 플레이리스트의 게시글. 표지는 그 곡의 앨범 표지다 */
const post = (id: string, albumCoverUrl: string) =>
  ({
    id,
    playlist: {
      customCoverUrl: null,
      playlistMusics: [
        { orderIndex: 0, music: { id: `m-${id}`, albumCoverUrl } },
      ],
    },
  }) as unknown as Post;

describe('NotiService.getNotisByUserId — 알림 목록', () => {
  let service: NotiService;
  const notiRepo = { find: jest.fn() };
  const postRepo = { find: jest.fn(), findOne: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotiService,
        { provide: getRepositoryToken(Noti), useValue: notiRepo },
        { provide: getRepositoryToken(Post), useValue: postRepo },
      ],
    }).compile();
    service = module.get(NotiService);
  });

  it('최신순으로 읽어 온다', async () => {
    notiRepo.find.mockResolvedValue([]);

    await service.getNotisByUserId('me');

    expect(notiRepo.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { receiver: { id: 'me' } },
        order: { createdAt: 'DESC', id: 'DESC' },
      }),
    );
  });

  it('좋아요·댓글 알림의 게시글은 알림 수와 상관없이 한 번에 읽고, 같은 게시글은 한 번만 찾는다', async () => {
    notiRepo.find.mockResolvedValue([
      noti('n1', NotiType.LIKE, 'p1'),
      noti('n2', NotiType.COMMENT, 'p2'),
      noti('n3', NotiType.LIKE, 'p1'),
      noti('n4', NotiType.FOLLOW, null),
    ]);
    postRepo.find.mockResolvedValue([
      post('p1', 'p1.png'),
      post('p2', 'p2.png'),
    ]);

    const result = await service.getNotisByUserId('me');

    expect(postRepo.find).toHaveBeenCalledTimes(1);
    expect(postRepo.find).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: In(['p1', 'p2']) } }),
    );
    expect(postRepo.findOne).not.toHaveBeenCalled();
    expect(result.map((n) => [n.id, n.thumbnailUrl])).toEqual([
      ['n1', 'p1.png'],
      ['n2', 'p2.png'],
      ['n3', 'p1.png'],
      ['n4', 'actor.png'],
    ]);
  });

  it('게시글 알림은 게시글을, 팔로우 알림은 보낸 사람을 가리킨다', async () => {
    notiRepo.find.mockResolvedValue([
      noti('n1', NotiType.LIKE, 'p1'),
      noti('n2', NotiType.FOLLOW, null),
    ]);
    postRepo.find.mockResolvedValue([post('p1', 'p1.png')]);

    const [like, follow] = await service.getNotisByUserId('me');

    expect(like).toMatchObject({
      relatedType: NotiRelatedType.POST,
      relatedId: 'p1',
      thumbnailShape: NotiThumbnailShapeType.SQUARE,
    });
    expect(follow).toMatchObject({
      relatedType: NotiRelatedType.USER,
      relatedId: 'actor',
      thumbnailShape: NotiThumbnailShapeType.CIRCLE,
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('게시글이 없어졌으면 썸네일을 비우고, 게시글 알림이 없으면 게시글을 읽지 않는다', async () => {
    notiRepo.find.mockResolvedValueOnce([noti('n1', NotiType.LIKE, 'gone')]);
    postRepo.find.mockResolvedValueOnce([]);
    const [orphan] = await service.getNotisByUserId('me');
    expect(orphan?.thumbnailUrl).toBe('');

    postRepo.find.mockClear();
    notiRepo.find.mockResolvedValueOnce([noti('n2', NotiType.FOLLOW, null)]);
    await service.getNotisByUserId('me');
    expect(postRepo.find).not.toHaveBeenCalled();
  });
});
