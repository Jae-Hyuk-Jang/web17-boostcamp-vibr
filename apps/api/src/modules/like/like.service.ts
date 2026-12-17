import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { LikeRepository } from './like.repository';
import { PostRepository } from '../post/post.repository';
import {
  CreateLikeDto,
  LikedUserDto,
  LikeStateResDto,
  NotiType,
} from '@repo/dto';
import { NotiService } from '../noti/noti.service';
import { isMissingReferenceError } from 'src/common/db-error';

/** 좋아요의 반영 직후 상태와, 이 요청이 상태를 바꿨는지(이미 그 상태였으면 false) */
export type LikeChange = { state: LikeStateResDto; isChanged: boolean };

@Injectable()
export class LikeService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly likeRepository: LikeRepository,
    private readonly postRepository: PostRepository,
    private readonly notiService: NotiService,
  ) {}

  /**
   * 좋아요. 이미 좋아요한 게시글이면 거절하지 않고 지금 상태를 돌려준다(다른 탭에서 먼저 눌렀거나 같은 요청이 겹친 경우).
   * 새로 누른 좋아요만 수를 올리고 알린다.
   */
  async addLike(
    userId: string,
    { postId }: CreateLikeDto,
  ): Promise<LikeChange> {
    const change = await this.dataSource.transaction(async (manager) => {
      const isChanged = await this.likeRepository
        .createLikeIfAbsent(manager, userId, postId)
        .catch((error: unknown) => {
          // 없는 게시글은 외래 키가 막는다. 취소와 같이 404로 돌려준다(예전에는 500)
          if (isMissingReferenceError(error)) {
            throw new NotFoundException('게시글을 찾을 수 없습니다.');
          }
          throw error;
        });
      if (isChanged) {
        await this.postRepository.incrementLikeCount(postId, manager);
      }
      const state = await this.likeStateAfterChange(manager, postId, true);
      return { state, isChanged };
    });

    if (change.isChanged) {
      // 알림 생성은 기다리지 않는다(실패해도 좋아요는 성공해야 한다)
      this.notiService
        .create({ type: NotiType.LIKE, actorId: userId, relatedId: postId })
        .catch(() => {});
    }

    return change;
  }

  /** 좋아요 취소. 좋아요하지 않은 게시글이면 거절하지 않고 지금 상태를 돌려준다 */
  async removeLike(userId: string, postId: string): Promise<LikeChange> {
    return this.dataSource.transaction(async (manager) => {
      const isChanged = await this.likeRepository.deleteLike(
        manager,
        userId,
        postId,
      );
      if (isChanged) {
        await this.postRepository.decrementLikeCount(postId, manager);
      }
      const state = await this.likeStateAfterChange(manager, postId, false);
      return { state, isChanged };
    });
  }

  /**
   * 좋아요 수를 바꾼 같은 트랜잭션에서 읽어, 이 요청이 반영된 직후의 상태를 돌려준다.
   * 바꾼 행은 커밋까지 잠겨 있어 다른 요청이 끼어들지 못하므로 정확한 값이다.
   * 웹은 먼저 고쳐 둔 값을 이 응답으로 맞춘다.
   */
  private async likeStateAfterChange(
    manager: EntityManager,
    postId: string,
    isLiked: boolean,
  ): Promise<LikeStateResDto> {
    const likeCount = await this.postRepository.findLikeCount(postId, manager);
    if (likeCount === null) {
      throw new NotFoundException('게시글을 찾을 수 없습니다.');
    }
    return { postId, isLiked, likeCount };
  }

  // 좋아요 누른 유저 목록 조회
  async getLikedUsers(postId: string): Promise<LikedUserDto[]> {
    const likes = await this.likeRepository.findLikedUsersByPostId(postId);

    // DTO 형태에 맞춰서 변환
    return likes.map((like) => ({
      id: like.user.id,
      nickname: like.user.nickname,
      profileImgUrl: like.user.profileImgUrl,
    }));
  }
}
