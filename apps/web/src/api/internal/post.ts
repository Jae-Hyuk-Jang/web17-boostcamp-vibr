import type { CursorPageDto, PostResponseDto as Post, UpdatePostRequestDto } from '@repo/dto';
import { internalClient } from './client';

const DEFAULT_PROFILE_POSTS_LIMIT = 12;

/** [GET] 특정 사용자의 게시글 목록(커서 페이지네이션). 게시글 상세와 같은 모양이다 */
export const getUserProfilePosts = async (userId: string, cursor?: string, limit = DEFAULT_PROFILE_POSTS_LIMIT) => {
  const { data } = await internalClient.get<CursorPageDto<Post>>(`/post/user/${userId}`, { params: { limit, cursor } });
  return data;
};

/** [GET] 게시글 상세 조회 (postId만 전달된 경우 모달에서 사용) */
export const getPostDetail = async (postId: string) => {
  const { data } = await internalClient.get<Post>(`/post/${postId}`);
  return data;
};

/** [POST] 게시글 생성 (Post 생성 시 music upsert 후 post_music 생성) */
export const createPost = async (formData: FormData) => {
  await internalClient.post('/post', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};

/** [DELETE] 게시글 삭제 */
export const deletePost = async (postId: string) => {
  await internalClient.delete(`/post/${postId}`);
};

/** [PATCH] 게시글 수정 (content만 수정) */
export const updatePost = async (postId: string, dto: UpdatePostRequestDto) => {
  await internalClient.patch(`/post/${postId}`, dto);
};
