import { Test, TestingModule } from '@nestjs/testing';
import { FollowService } from './follow.service';
import { FollowRepository } from './follow.repository';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CreateFollowDto, DeleteFollowDto } from '@repo/dto';
import { NotiService } from '../noti/noti.service';

// Mock용 데이터 생성 헬퍼
const mockUser = (id: string, name: string) => ({
  id,
  name,
  email: `${name}@test.com`,
  // 필요한 UserDto 필드들 추가
});

const mockFollow = (
  id: string,
  followerId: string,
  followingId: string,
  createdAt: Date,
) => ({
  id,
  userId: followerId,
  followingUserId: followingId, // 내가 팔로우 하는 사람
  createdAt,
  followedUser: mockUser(followingId, 'FollowingUser'), // getFollowings용 (내가 팔로우한 사람 정보)
  followingUser: mockUser(followerId, 'FollowerUser'), // getFollowers용 (나를 팔로우한 사람 정보)
});

/** mock이 처음 불린 순서. 불린 적이 없으면 -1 */
const firstCallOrder = (mock: jest.Mock) =>
  mock.mock.invocationCallOrder[0] ?? -1;

describe('FollowService', () => {
  let service: FollowService;
  let repository: FollowRepository;

  // Repository Mock 정의
  const mockFollowRepository = {
    createFollowIfAbsent: jest.fn(),
    removeFollow: jest.fn(),
    getFollowings: jest.fn(),
    getFollowers: jest.fn(),
    countFollowers: jest.fn(),
    countFollowing: jest.fn(),
  };

  // DataSource Mock 정의 (Service 생성자에서 요구하므로)
  const mockDataSource = {};

  // NotiService Mock 정의 (addFollow에서 팔로우 알림 생성에 사용)
  const mockNotiService = {
    create: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FollowService,
        { provide: FollowRepository, useValue: mockFollowRepository },
        { provide: DataSource, useValue: mockDataSource },
        { provide: NotiService, useValue: mockNotiService },
      ],
    }).compile();

    service = module.get<FollowService>(FollowService);
    repository = module.get<FollowRepository>(FollowRepository);

    // 각 테스트 실행 전 Mock 초기화
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('addFollow', () => {
    const dto: CreateFollowDto = { otherUserId: 'user-2' };

    it('팔로우를 저장하고 알린 뒤, 반영한 뒤에 센 상대의 팔로워 수와 내 팔로잉 수를 돌려준다', async () => {
      mockFollowRepository.createFollowIfAbsent.mockResolvedValue(true);
      mockFollowRepository.countFollowers.mockResolvedValue(4);
      mockFollowRepository.countFollowing.mockResolvedValue(6);

      const result = await service.addFollow('user-1', dto);

      expect(repository.createFollowIfAbsent).toHaveBeenCalledWith(
        'user-1',
        'user-2',
      );
      expect(mockFollowRepository.countFollowers).toHaveBeenCalledWith(
        'user-2',
      );
      expect(mockFollowRepository.countFollowing).toHaveBeenCalledWith(
        'user-1',
      );
      expect(
        firstCallOrder(mockFollowRepository.createFollowIfAbsent),
      ).toBeLessThan(firstCallOrder(mockFollowRepository.countFollowers));
      expect(mockNotiService.create).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        state: {
          userId: 'user-2',
          isFollowing: true,
          followerCount: 4,
          myFollowingCount: 6,
        },
        isChanged: true,
      });
    });

    it('이미 팔로우한 사람이면 거절하지 않고(예전에는 500), 알리지 않은 채 지금 상태를 돌려준다', async () => {
      mockFollowRepository.createFollowIfAbsent.mockResolvedValue(false);
      mockFollowRepository.countFollowers.mockResolvedValue(4);
      mockFollowRepository.countFollowing.mockResolvedValue(6);

      const result = await service.addFollow('user-1', dto);

      expect(mockNotiService.create).not.toHaveBeenCalled();
      expect(result).toEqual({
        state: {
          userId: 'user-2',
          isFollowing: true,
          followerCount: 4,
          myFollowingCount: 6,
        },
        isChanged: false,
      });
    });

    it('없는 사용자를 팔로우하면 외래 키 오류를 404로 돌려주고 알리지 않는다(예전에는 500)', async () => {
      mockFollowRepository.createFollowIfAbsent.mockRejectedValue(
        Object.assign(new Error('fk'), { code: 'ER_NO_REFERENCED_ROW_2' }),
      );

      await expect(service.addFollow('user-1', dto)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(mockNotiService.create).not.toHaveBeenCalled();
    });

    it('다른 저장 오류는 404로 바꾸지 않고 그대로 던진다', async () => {
      const error = new Error('connection lost');
      mockFollowRepository.createFollowIfAbsent.mockRejectedValue(error);

      await expect(service.addFollow('user-1', dto)).rejects.toBe(error);
    });

    it('자기 자신은 팔로우하지 않고 400을 돌려준다', async () => {
      await expect(
        service.addFollow('user-1', { otherUserId: 'user-1' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockFollowRepository.createFollowIfAbsent).not.toHaveBeenCalled();
    });
  });

  describe('removeFollow', () => {
    const dto: DeleteFollowDto = { otherUserId: 'user-2' };

    it.each([
      ['팔로우를 지운 뒤', true],
      ['팔로우하지 않은 사람이어도 거절하지 않고', false],
    ])(
      '%s 센 수와 함께 팔로우하지 않은 상태를 돌려준다',
      async (_name, isDeleted) => {
        mockFollowRepository.removeFollow.mockResolvedValue(isDeleted);
        mockFollowRepository.countFollowers.mockResolvedValue(2);
        mockFollowRepository.countFollowing.mockResolvedValue(4);

        const result = await service.removeFollow('user-1', dto);

        expect(repository.removeFollow).toHaveBeenCalledWith(
          'user-1',
          'user-2',
        );
        expect(firstCallOrder(mockFollowRepository.removeFollow)).toBeLessThan(
          firstCallOrder(mockFollowRepository.countFollowing),
        );
        expect(result).toEqual({
          state: {
            userId: 'user-2',
            isFollowing: false,
            followerCount: 2,
            myFollowingCount: 4,
          },
          isChanged: isDeleted,
        });
      },
    );
  });

  describe('getFollowings', () => {
    const userId = 'my-id';
    const limit = 2;

    it('should return paginated follows without cursor (First Page)', async () => {
      // limit(2) + 1 = 3개의 데이터를 리턴한다고 가정 (다음 페이지가 있는 경우)
      const now = new Date();
      const follows = [
        mockFollow('f1', userId, 'u1', now),
        mockFollow('f2', userId, 'u2', now),
        mockFollow('f3', userId, 'u3', now), // Extra item
      ];

      mockFollowRepository.getFollowings.mockResolvedValue(follows);

      const result = await service.getFollowings(userId, limit);

      // 1. Repository 호출 검증 (limit + 1 전달 확인)
      expect(repository.getFollowings).toHaveBeenCalledWith(
        userId,
        limit + 1,
        null,
      );

      // 3. 실제 데이터는 limit 개수만큼만 잘려서 와야 함
      expect(result.items).toHaveLength(limit);
      expect(result.items[0]!.id).toBe('u1'); // followedUser가 매핑되었는지 확인

      // 4. nextCursor 확인 (마지막 아이템의 createdAt)
      expect(result.nextCursor).toBe(follows[1]!.createdAt.toISOString());
    });

    it('should return paginated follows with cursor', async () => {
      const cursorDate = new Date('2024-01-01');
      const cursor = cursorDate.toISOString();
      const follows = [mockFollow('f1', userId, 'u1', cursorDate)];

      mockFollowRepository.getFollowings.mockResolvedValue(follows);

      await service.getFollowings(userId, limit, cursor);

      // 커서 디코딩 후 Repository에 Date 객체로 전달되는지 확인
      expect(repository.getFollowings).toHaveBeenCalledWith(
        userId,
        limit + 1,
        expect.any(Date), // Date 객체인지 확인
      );
    });

    it('should handle last page (no nextCursor)', async () => {
      const follows = [mockFollow('f1', userId, 'u1', new Date())]; // limit(2)보다 적음

      mockFollowRepository.getFollowings.mockResolvedValue(follows);

      const result = await service.getFollowings(userId, limit);

      expect(result.nextCursor).toBeUndefined();
      expect(result.items).toHaveLength(1);
    });
  });

  describe('getFollowers', () => {
    const userId = 'my-id';
    const limit = 2;

    it('should return paginated followers correctly (Composite Cursor)', async () => {
      const now = new Date();
      // 팔로워 목록: 나를 팔로우 하는 사람들
      const follows = [
        mockFollow('f1', 'u1', userId, now),
        mockFollow('f2', 'u2', userId, now),
        mockFollow('f3', 'u3', userId, now),
      ];

      mockFollowRepository.getFollowers.mockResolvedValue(follows);

      const result = await service.getFollowers(userId, limit);

      expect(repository.getFollowers).toHaveBeenCalledWith(
        userId,
        limit + 1,
        null,
        null,
      );

      expect(result.nextCursor).toBeDefined();
      expect(result.items[0]!.id).toBe('u1'); // followingUser가 매핑되었는지 확인

      // **중요**: getFollowers는 커서가 "Date_ID" 형태여야 함
      const expectedCursor = `${follows[1]!.createdAt.toISOString()}_${follows[1]!.followingUserId}`;
      expect(result.nextCursor).toBe(expectedCursor);
    });

    it('should decode composite cursor correctly', async () => {
      const dateStr = '2024-01-01T00:00:00.000Z';
      const lastId = 'last-user-id';
      const cursor = `${dateStr}_${lastId}`;

      mockFollowRepository.getFollowers.mockResolvedValue([]);

      await service.getFollowers(userId, limit, cursor);

      // decodeCursor 로직 검증
      expect(repository.getFollowers).toHaveBeenCalledWith(
        userId,
        limit + 1,
        new Date(dateStr), // 날짜 파싱 확인
        lastId, // ID 파싱 확인
      );
    });
  });
});
