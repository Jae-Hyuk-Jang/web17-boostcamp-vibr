import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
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
    createLikeIfAbsent: jest.fn(),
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
    it('새로 누른 좋아요는 같은 트랜잭션에서 수를 올린 뒤 읽어, 반영된 직후의 상태를 돌려주고 알린다', async () => {
      mockLikeRepository.createLikeIfAbsent.mockResolvedValue(true);
      mockPostRepository.findLikeCount.mockResolvedValue(8);

      const result = await service.addLike(USER_ID, { postId: POST_ID });

      expect(result).toEqual({
        state: { postId: POST_ID, isLiked: true, likeCount: 8 },
        isChanged: true,
      });
      expect(mockLikeRepository.createLikeIfAbsent).toHaveBeenCalledWith(
        manager,
        USER_ID,
        POST_ID,
      );
      expect(mockPostRepository.incrementLikeCount).toHaveBeenCalledWith(
        POST_ID,
        manager,
      );
      // 숫자를 늘린 뒤에 같은 트랜잭션에서 읽어야 이 요청이 반영된 값이다
      expect(mockPostRepository.findLikeCount).toHaveBeenCalledWith(
        POST_ID,
        manager,
      );
      expect(
        firstCallOrder(mockPostRepository.incrementLikeCount),
      ).toBeLessThan(firstCallOrder(mockPostRepository.findLikeCount));
      expect(mockNotiService.create).toHaveBeenCalledTimes(1);
    });

    it('이미 좋아요한 게시글이면 거절하지 않고, 수를 바꾸거나 알리지 않은 채 지금 상태를 돌려준다', async () => {
      mockLikeRepository.createLikeIfAbsent.mockResolvedValue(false);
      mockPostRepository.findLikeCount.mockResolvedValue(5);

      const result = await service.addLike(USER_ID, { postId: POST_ID });

      expect(result).toEqual({
        state: { postId: POST_ID, isLiked: true, likeCount: 5 },
        isChanged: false,
      });
      expect(mockPostRepository.incrementLikeCount).not.toHaveBeenCalled();
      expect(mockNotiService.create).not.toHaveBeenCalled();
    });

    it('없는 게시글이면 외래 키 오류를 404로 돌려주고, 수를 바꾸거나 알리지 않는다(예전에는 500)', async () => {
      mockLikeRepository.createLikeIfAbsent.mockRejectedValue(
        Object.assign(new Error('fk'), { code: 'ER_NO_REFERENCED_ROW_2' }),
      );

      await expect(
        service.addLike(USER_ID, { postId: POST_ID }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(mockPostRepository.incrementLikeCount).not.toHaveBeenCalled();
      expect(mockNotiService.create).not.toHaveBeenCalled();
    });
  });

  describe('removeLike', () => {
    it('취소를 반영한 같은 트랜잭션에서 수를 줄인 뒤 읽어, 반영된 직후의 상태를 돌려준다', async () => {
      mockLikeRepository.deleteLike.mockResolvedValue(true);
      mockPostRepository.findLikeCount.mockResolvedValue(7);

      const result = await service.removeLike(USER_ID, POST_ID);

      expect(result).toEqual({
        state: { postId: POST_ID, isLiked: false, likeCount: 7 },
        isChanged: true,
      });
      expect(mockPostRepository.decrementLikeCount).toHaveBeenCalledWith(
        POST_ID,
        manager,
      );
      expect(
        firstCallOrder(mockPostRepository.decrementLikeCount),
      ).toBeLessThan(firstCallOrder(mockPostRepository.findLikeCount));
    });

    it('좋아요하지 않은 게시글이면 거절하지 않고, 수를 바꾸지 않은 채 지금 상태를 돌려준다', async () => {
      mockLikeRepository.deleteLike.mockResolvedValue(false);
      mockPostRepository.findLikeCount.mockResolvedValue(7);

      const result = await service.removeLike(USER_ID, POST_ID);

      expect(result).toEqual({
        state: { postId: POST_ID, isLiked: false, likeCount: 7 },
        isChanged: false,
      });
      expect(mockPostRepository.decrementLikeCount).not.toHaveBeenCalled();
    });
  });
});
