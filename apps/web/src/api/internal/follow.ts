import { internalClient } from './client';
import type { CreateFollowDto, CursorPageDto, DeleteFollowDto, UserWithFollowStatusDto } from '@repo/dto';

const DEFAULT_FOLLOW_LIMIT = 10;

/** [GET] 한 사용자의 팔로워 목록(follower) 또는 팔로잉 목록(following). 커서 페이지네이션 */
export const getFollowUsers = async (type: 'follower' | 'following', userId: string, cursor?: string, limit = DEFAULT_FOLLOW_LIMIT) => {
  const { data } = await internalClient.get<CursorPageDto<UserWithFollowStatusDto>>(`/follow/${type}/${userId}`, { params: { limit, cursor } });
  return data;
};

/** [POST] 팔로우 */
export const addFollow = async (otherUserId: string) => {
  const body: CreateFollowDto = { otherUserId };
  await internalClient.post('/follow', body);
};

/** [DELETE] 팔로우 취소 */
export const removeFollow = async (otherUserId: string) => {
  const data: DeleteFollowDto = { otherUserId };
  await internalClient.delete('/follow', { data });
};
