import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource, EntityManager } from 'typeorm';
import { LikeService } from './like.service';
import { LikeRepository } from './like.repository';
import { PostRepository } from '../post/post.repository';
import { NotiService } from '../noti/noti.service';

const USER_ID = 'user-1';
const POST_ID = 'post-1';

/** mock이 처음 불린 순서. 불린 적이 없으면 -1 */
const firstCallOrder = (mock: jest.Mock) =>
  mock.mock.invocationCallOrder[0] ?? -1;

describe('LikeService', () => {
  let service: LikeService;

  // 트랜잭션 콜백에 넘어가는 manager. 같은 트랜잭션에서 읽고 쓰는지 확인하는 데 쓴다
  const manager = {} as EntityManager;

  const mockDataSource = {
    transaction: jest.fn((run: (m: EntityManager) => Promise<unknown>) =>
      run(manager),
    ),
  };

  const mockLikeRepository = {
    checkIsLiked: jest.fn(),
    createLike: jest.fn(),
    deleteLike: jest.fn(),
  };

  const mockPostRepository = {
    incrementLikeCount: jest.fn(),
    decrementLikeCount: jest.fn(),
    findLikeCount: jest.fn(),
  };

  const mockNotiService = {
    create: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LikeService,
        { provide: DataSource, useValue: mockDataSource },
        { provide: LikeRepository, useValue: mockLikeRepository },
        { provide: PostRepository, useValue: mockPostRepository },
        { provide: NotiService, useValue: mockNotiService },
      ],
    }).compile();

    service = module.get<LikeService>(LikeService);

    jest.clearAllMocks();
    mockNotiService.create.mockResolvedValue(undefined);
  });

  describe('addLike', () => {
    it('좋아요를 반영한 같은 트랜잭션에서 좋아요 수를 읽어, 반영된 직후의 상태를 돌려준다', async () => {
      mockLikeRepository.checkIsLiked.mockResolvedValue(false);
      mockPostRepository.findLikeCount.mockResolvedValue(8);

      const result = await service.addLike(USER_ID, { postId: POST_ID });

      expect(result).toEqual({ postId: POST_ID, isLiked: true, likeCount: 8 });
      expect(mockLikeRepository.createLike).toHaveBeenCalledWith(
        manager,
        USER_ID,
        POST_ID,
      );
      expect(mockPostRepository.incrementLikeCount).toHaveBeenCalledWith(
        POST_ID,
        manager,
      );
      expect(mockPostRepository.findLikeCount).toHaveBeenCalledWith(
        POST_ID,
        manager,
      );
      // 숫자를 늘린 뒤에 읽어야 이 요청이 반영된 값이다
      expect(
        firstCallOrder(mockPostRepository.incrementLikeCount),
      ).toBeLessThan(firstCallOrder(mockPostRepository.findLikeCount));
    });

    it('이미 좋아요한 게시글이면 409로 거절하고 좋아요 수를 바꾸지 않는다', async () => {
      mockLikeRepository.checkIsLiked.mockResolvedValue(true);

      await expect(
        service.addLike(USER_ID, { postId: POST_ID }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(mockLikeRepository.createLike).not.toHaveBeenCalled();
      expect(mockPostRepository.incrementLikeCount).not.toHaveBeenCalled();
      expect(mockNotiService.create).not.toHaveBeenCalled();
    });

    it('동시에 들어온 요청으로 기본 키가 겹치면(MySQL ER_DUP_ENTRY) 500이 아니라 409로 거절한다', async () => {
      mockLikeRepository.checkIsLiked.mockResolvedValue(false);
      mockLikeRepository.createLike.mockRejectedValue(
        Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' }),
      );

      await expect(
        service.addLike(USER_ID, { postId: POST_ID }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(mockPostRepository.incrementLikeCount).not.toHaveBeenCalled();
    });
  });

  describe('removeLike', () => {
    it('취소를 반영한 같은 트랜잭션에서 좋아요 수를 읽어, 반영된 직후의 상태를 돌려준다', async () => {
      mockLikeRepository.deleteLike.mockResolvedValue(true);
      mockPostRepository.findLikeCount.mockResolvedValue(7);

      const result = await service.removeLike(USER_ID, POST_ID);

      expect(result).toEqual({ postId: POST_ID, isLiked: false, likeCount: 7 });
      expect(mockPostRepository.decrementLikeCount).toHaveBeenCalledWith(
        POST_ID,
        manager,
      );
      expect(mockPostRepository.findLikeCount).toHaveBeenCalledWith(
        POST_ID,
        manager,
      );
      expect(
        firstCallOrder(mockPostRepository.decrementLikeCount),
      ).toBeLessThan(firstCallOrder(mockPostRepository.findLikeCount));
    });

    it('좋아요한 적이 없거나 이미 취소했으면 404로 거절하고 좋아요 수를 바꾸지 않는다', async () => {
      mockLikeRepository.deleteLike.mockResolvedValue(false);

      await expect(service.removeLike(USER_ID, POST_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(mockPostRepository.decrementLikeCount).not.toHaveBeenCalled();
      expect(mockPostRepository.findLikeCount).not.toHaveBeenCalled();
    });
  });
});
