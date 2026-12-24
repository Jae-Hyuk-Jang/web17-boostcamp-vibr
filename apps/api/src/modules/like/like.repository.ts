import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { Like } from './entities/like.entity';
import { isDuplicateEntryError } from 'src/common/db-error';

@Injectable()
export class LikeRepository {
  constructor(
    @InjectRepository(Like)
    private readonly repository: Repository<Like>,
  ) {}

  /** 좋아요를 만들고, 만들었는지 돌려준다. 이미 있으면(동시에 들어온 같은 요청 포함) 기본 키가 막아 false */
  async createLikeIfAbsent(
    manager: EntityManager,
    userId: string,
    postId: string,
  ): Promise<boolean> {
    try {
      await manager.insert(Like, { userId, postId });
      return true;
    } catch (error) {
      if (isDuplicateEntryError(error)) return false;
      throw error;
    }
  }

  async deleteLike(
    manager: EntityManager,
    userId: string,
    postId: string,
  ): Promise<boolean> {
    const result = await manager.delete(Like, { userId, postId });
    return result.affected ? result.affected > 0 : false;
  }

  async findLikedUsersByPostId(postId: string): Promise<Like[]> {
    return this.repository.find({
      where: { postId },
      relations: ['user'],
      select: {
        userId: true,
        createdAt: true,
        user: {
          id: true,
          nickname: true,
          profileImgUrl: true,
        },
      },
      order: { createdAt: 'DESC' },
    });
  }

  async isPostLikedByUser(postId: string, userId: string): Promise<boolean> {
    return await this.repository.exists({
      where: { postId, userId },
    });
  }
}
