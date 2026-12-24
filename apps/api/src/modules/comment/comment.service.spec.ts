import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';

import { CommentService } from './comment.service';
import { CommentRepository } from './comment.repository';
import { Comment } from './entities/comment.entity';
import { PostRepository } from '../post/post.repository';
import { NotiService } from '../noti/noti.service';

const author = { id: 'me', nickname: '나', profileImgUrl: 'me.png' };

const savedComment = (id: string, content: string) =>
  ({
    id,
    content,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    author,
  }) as unknown as Comment;

describe('CommentService — 댓글 쓰기와 목록', () => {
  let service: CommentService;
  const manager = { tx: true };
  const commentRepository = {
    createComment: jest.fn(),
    findCommentById: jest.fn(),
    findCommentsByPostId: jest.fn(),
  };
  const postRepository = {
    findPostById: jest.fn(),
    incrementCommentCount: jest.fn(),
  };
  const notiService = { create: jest.fn().mockResolvedValue(undefined) };
  const dataSource = {
    transaction: jest.fn((run: (m: typeof manager) => unknown) => run(manager)),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommentService,
        { provide: CommentRepository, useValue: commentRepository },
        { provide: PostRepository, useValue: postRepository },
        { provide: NotiService, useValue: notiService },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    service = module.get(CommentService);
  });

  it('댓글을 쓰면 만든 댓글을 작성자 정보와 함께 돌려준다', async () => {
    postRepository.findPostById.mockResolvedValue({ id: 'post-1' });
    commentRepository.createComment.mockResolvedValue({ id: 'c1' });
    commentRepository.findCommentById.mockResolvedValue(
      savedComment('c1', '좋아요'),
    );

    const result = await service.createComment('me', {
      postId: 'post-1',
      content: '좋아요',
    });

    expect(result).toEqual({
      id: 'c1',
      content: '좋아요',
      createdAt: '2026-01-01T00:00:00.000Z',
      author,
    });
    // 작성자 정보는 같은 트랜잭션에서 다시 읽는다
    expect(commentRepository.findCommentById).toHaveBeenCalledWith(
      'c1',
      manager,
    );
    expect(postRepository.incrementCommentCount).toHaveBeenCalledWith(
      'post-1',
      manager,
    );
  });

  it('게시글이 없으면 댓글을 만들지 않는다', async () => {
    postRepository.findPostById.mockResolvedValue(null);

    await expect(
      service.createComment('me', { postId: 'gone', content: '댓글' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(commentRepository.createComment).not.toHaveBeenCalled();
  });

  it('댓글 목록은 감싸지 않은 배열로, 받은 순서대로 준다', async () => {
    commentRepository.findCommentsByPostId.mockResolvedValue([
      savedComment('c1', '첫 댓글'),
      savedComment('c2', '둘째 댓글'),
    ]);

    const result = await service.getComments('post-1');

    expect(result.map((c) => [c.id, c.content])).toEqual([
      ['c1', '첫 댓글'],
      ['c2', '둘째 댓글'],
    ]);
    expect(result[0]?.author).toEqual(author);
  });
});
