import { In } from 'typeorm';
import { PostService } from './post.service';
import type { Post } from './entities/post.entity';

const createdAt = (minute: number) =>
  new Date(`2026-12-01T00:${String(minute).padStart(2, '0')}:00.000Z`);

const mockPost = (id: string, minute: number) =>
  ({
    id,
    createdAt: createdAt(minute),
    likeCount: 0,
    commentCount: 0,
    author: { id: 'author', nickname: 'author', profileImgUrl: null },
    playlist: {
      id: `playlist-${id}`,
      title: '플레이리스트',
      description: '',
      customCoverUrl: null,
      updatedAt: createdAt(minute),
      playlistMusics: [],
    },
  }) as unknown as Post;

describe('PostService.getByUserId — 사용자의 게시글 목록', () => {
  const postRepository = { getPublicPostsByUser: jest.fn() };
  const likeRepo = { find: jest.fn() };
  const service = new PostService(
    {} as never,
    {} as never,
    postRepository as never,
    likeRepo as never,
    {} as never,
    {} as never,
  );

  beforeEach(() => jest.clearAllMocks());

  it('보는 사람이 좋아요한 게시글만 isLiked가 true이고, 좋아요 여부는 한 번에 조회한다', async () => {
    postRepository.getPublicPostsByUser.mockResolvedValue([
      mockPost('a', 3),
      mockPost('b', 2),
    ]);
    likeRepo.find.mockResolvedValue([{ postId: 'b' }]);

    const page = await service.getByUserId('author', 'viewer', 12);

    expect(page.items.map((post) => [post.id, post.isLiked])).toEqual([
      ['a', false],
      ['b', true],
    ]);
    expect(likeRepo.find).toHaveBeenCalledTimes(1);
    expect(likeRepo.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'viewer', postId: In(['a', 'b']) },
      }),
    );
  });

  it('비로그인이면 좋아요를 조회하지 않고 모두 false다', async () => {
    postRepository.getPublicPostsByUser.mockResolvedValue([mockPost('a', 3)]);

    const page = await service.getByUserId('author', null, 12);

    expect(page.items[0]!.isLiked).toBe(false);
    expect(likeRepo.find).not.toHaveBeenCalled();
  });

  it('limit보다 하나 더 받았을 때만 다음 커서를 주고, 커서는 그 페이지 마지막 게시글이다', async () => {
    postRepository.getPublicPostsByUser.mockResolvedValue([
      mockPost('a', 3),
      mockPost('b', 2),
      mockPost('c', 1),
    ]);
    likeRepo.find.mockResolvedValue([]);

    const page = await service.getByUserId('author', 'viewer', 2);

    expect(postRepository.getPublicPostsByUser).toHaveBeenCalledWith(
      'author',
      3,
      null,
    );
    expect(page.items.map((post) => post.id)).toEqual(['a', 'b']);
    expect(page.nextCursor).toBe(`${createdAt(2).toISOString()}_b`);
  });

  it('limit만큼만 받으면 마지막 페이지라 다음 커서가 없다', async () => {
    postRepository.getPublicPostsByUser.mockResolvedValue([
      mockPost('a', 3),
      mockPost('b', 2),
    ]);
    likeRepo.find.mockResolvedValue([]);

    const page = await service.getByUserId('author', 'viewer', 2);

    expect(page.nextCursor).toBeUndefined();
  });
});
