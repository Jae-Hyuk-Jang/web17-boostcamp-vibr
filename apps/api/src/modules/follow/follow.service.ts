import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { FollowRepository } from './follow.repository';
import { Follow } from './entities/follow.entity';
import {
  CreateFollowDto,
  DeleteFollowDto,
  FollowStateResDto,
  UserDto,
  NotiType,
} from '@repo/dto';
import type { CursorPageDto, UserWithFollowStatusDto } from '@repo/dto';
import { toCursorPage } from 'src/common/cursor-page';
import { NotiService } from '../noti/noti.service';

@Injectable()
export class FollowService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly followRepository: FollowRepository,
    private readonly notiService: NotiService,
  ) {}

  async addFollow(
    userId: string,
    createFollowDto: CreateFollowDto,
  ): Promise<FollowStateResDto> {
    const { otherUserId } = createFollowDto;

    await this.followRepository.createFollow(userId, otherUserId);

    await this.notiService.create({
      type: NotiType.FOLLOW,
      receiverId: otherUserId,
      actorId: userId,
    });

    return this.followStateAfterChange(userId, otherUserId, true);
  }

  async removeFollow(
    userId: string,
    deleteFollowDto: DeleteFollowDto,
  ): Promise<FollowStateResDto> {
    const { otherUserId } = deleteFollowDto;

    await this.followRepository.removeFollow(userId, otherUserId);
    return this.followStateAfterChange(userId, otherUserId, false);
  }

  /**
   * 팔로우·취소를 반영한 뒤에 센 상대의 팔로워 수와 내 팔로잉 수. 웹은 프로필을 다시 받지 않고 이 값으로 맞춘다
   * (그 사이 다른 사람의 팔로우도 들어 있다)
   */
  private async followStateAfterChange(
    userId: string,
    otherUserId: string,
    isFollowing: boolean,
  ): Promise<FollowStateResDto> {
    const [followerCount, myFollowingCount] = await Promise.all([
      this.followRepository.countFollowers(otherUserId),
      this.followRepository.countFollowing(userId),
    ]);
    return {
      userId: otherUserId,
      isFollowing,
      followerCount,
      myFollowingCount,
    };
  }

  async getFollowingIds(
    currentUserId: string,
    targetUserIds: string[],
  ): Promise<string[]> {
    return this.followRepository.findFollowingStatus(
      currentUserId,
      targetUserIds,
    );
  }

  async getFollowings(
    targetUserId: string,
    limit: number,
    cursor?: string,
    userId?: string,
  ) {
    const { date: cursorDate } = this.decodeCursor(cursor);

    const follows = await this.followRepository.getFollowings(
      targetUserId,
      limit + 1,
      cursorDate,
    );

    return this.paginate(
      follows,
      limit,
      (follow) => follow.followedUser,
      (follow) => follow.createdAt.toISOString(),
      userId,
    );
  }

  async getFollowers(
    targetUserId: string,
    limit: number,
    cursor?: string,
    userId?: string,
  ) {
    const { date: cursorDate, id: cursorId } = this.decodeCursor(cursor);

    const follows = await this.followRepository.getFollowers(
      targetUserId,
      limit + 1,
      cursorDate,
      cursorId,
    );

    return this.paginate(
      follows,
      limit,
      (follow) => follow.followingUser,
      (follow) => `${follow.createdAt.toISOString()}_${follow.followingUserId}`,
      userId,
    );
  }

  // 커서 문자열 파싱 Date_Id
  private decodeCursor(cursor?: string): {
    date: Date | null;
    id: string | null;
  } {
    if (!cursor) {
      return { date: null, id: null };
    }

    const splitIndex = cursor.lastIndexOf('_');

    if (splitIndex !== -1) {
      return {
        date: new Date(cursor.substring(0, splitIndex)),
        id: cursor.substring(splitIndex + 1),
      };
    } else {
      return {
        date: new Date(cursor),
        id: null,
      };
    }
  }

  private async paginate(
    follows: Follow[],
    limit: number,
    userExtractor: (follow: Follow) => UserDto,
    cursorGenerator: (lastItem: Follow) => string,
    userId?: string,
  ): Promise<CursorPageDto<UserWithFollowStatusDto>> {
    const { items: targetFollows, nextCursor } = toCursorPage(
      follows,
      limit,
      cursorGenerator,
    );

    // 표시될 유저의 팔로우 여부 확인
    let followingSet = new Set<string>();
    if (userId && targetFollows.length > 0) {
      const targetUserIds = targetFollows.map((f) => userExtractor(f).id);

      const followingIds = await this.getFollowingIds(userId, targetUserIds);

      followingSet = new Set(followingIds);
    }

    const users = targetFollows.map((follow) => {
      const user = userExtractor(follow);
      return {
        id: user.id,
        nickname: user.nickname,
        profileImgUrl: user.profileImgUrl ?? null,
        isFollowing: followingSet.has(user.id),
      };
    });

    return { items: users, nextCursor };
  }

  async countFollow(userId: string) {
    const follower = await this.followRepository.countFollowers(userId);
    const following = await this.followRepository.countFollowing(userId);

    return {
      followerCount: follower,
      followingCount: following,
    };
  }
}
