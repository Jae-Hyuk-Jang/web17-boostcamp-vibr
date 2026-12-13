import {
  Injectable,
  ConflictException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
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

@Injectable()
export class LikeService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly likeRepository: LikeRepository,
    private readonly postRepository: PostRepository,
    private readonly notiService: NotiService,
  ) {}

  // 좋아요 생성
  async addLike(
    userId: string,
    createLikeDto: CreateLikeDto,
  ): Promise<LikeStateResDto> {
    const { postId } = createLikeDto;

    const txResult = await this.dataSource.transaction(async (manager) => {
      // 좋아요 존재 여부 확인
      const isLiked = await this.likeRepository.checkIsLiked(userId, postId);
      if (isLiked) {
        throw new ConflictException('이미 좋아요를 누른 게시물입니다.');
      }

      try {
        await this.likeRepository.createLike(manager, userId, postId);
        await this.postRepository.incrementLikeCount(postId, manager);
      } catch (error) {
        // 같은 사용자의 요청이 동시에 들어와 기본 키(사용자, 게시글)가 겹친 경우
        if (
          error instanceof Error &&
          'code' in error &&
          (error.code === 'ER_DUP_ENTRY' || error.code === '23505')
        ) {
          throw new ConflictException('이미 좋아요를 누른 게시물입니다.');
        }
        throw new InternalServerErrorException('좋아요 처리에 실패했습니다.');
      }

      return this.likeStateAfterChange(manager, postId, true);
    });

    // 알림 생성은 await 안 함 (실패해도 좋아요 기능은 성공해야 함)
    this.notiService
      .create({
        type: NotiType.LIKE,
        actorId: userId,
        relatedId: postId,
      })
      .catch(() => {});

    return txResult;
  }

  // 좋아요 취소
  async removeLike(userId: string, postId: string): Promise<LikeStateResDto> {
    const txResult = await this.dataSource.transaction(async (manager) => {
      const isDeleted = await this.likeRepository.deleteLike(
        manager,
        userId,
        postId,
      );

      if (!isDeleted) {
        throw new NotFoundException(
          '좋아요 정보가 없거나 이미 취소되었습니다.',
        );
      }

      await this.postRepository.decrementLikeCount(postId, manager);

      return this.likeStateAfterChange(manager, postId, false);
    });

    return txResult;
  }

  /**
   * 좋아요 수를 바꾼 같은 트랜잭션에서 읽어, 이 요청이 반영된 직후의 상태를 돌려준다.
   * 바꾼 행은 커밋까지 잠겨 있어 다른 요청이 끼어들지 못하므로 정확한 값이다.
   * 클라이언트는 먼저 고쳐 둔 값을 이 응답으로 맞춘다.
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
