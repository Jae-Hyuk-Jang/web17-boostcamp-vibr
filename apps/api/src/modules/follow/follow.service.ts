import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
import { isMissingReferenceError } from 'src/common/db-error';
import { NotiService } from '../noti/noti.service';

/** 팔로우의 반영 직후 상태와, 이 요청이 상태를 바꿨는지(이미 그 상태였으면 false) */
export type FollowChange = { state: FollowStateResDto; isChanged: boolean };

@Injectable()
export class FollowService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly followRepository: FollowRepository,
    private readonly notiService: NotiService,
  ) {}

  /**
   * 팔로우. 이미 팔로우한 사람이면 거절하지 않고 지금 상태를 돌려준다(다른 탭에서 먼저 눌렀거나 같은 요청이 겹친 경우).
   * 새로 한 팔로우만 알린다. 없는 사용자는 외래 키가 막아 404로 돌려준다(예전에는 500).
   */
  async addFollow(
    userId: string,
    { otherUserId }: CreateFollowDto,
  ): Promise<FollowChange> {
    if (userId === otherUserId) {
      throw new BadRequestException('자기 자신은 팔로우할 수 없습니다.');
    }
    const isChanged = await this.followRepository
      .createFollowIfAbsent(userId, otherUserId)
      .catch((error: unknown) => {
        if (isMissingReferenceError(error)) {
          throw new NotFoundException('사용자를 찾을 수 없습니다.');
        }
        throw error;
      });
    if (isChanged) {
      await this.notiService.create({
        type: NotiType.FOLLOW,
        receiverId: otherUserId,
        actorId: userId,
      });
    }
    const state = await this.followStateAfterChange(userId, otherUserId, true);
    return { state, isChanged };
  }

  /** 팔로우 취소. 팔로우하지 않은 사람이면 거절하지 않고 지금 상태를 돌려준다 */
  async removeFollow(
    userId: string,
    { otherUserId }: DeleteFollowDto,
  ): Promise<FollowChange> {
    const isChanged = await this.followRepository.removeFollow(
      userId,
      otherUserId,
    );
    const state = await this.followStateAfterChange(userId, otherUserId, false);
    return { state, isChanged };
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
