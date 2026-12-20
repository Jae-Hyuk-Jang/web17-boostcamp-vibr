import { internalClient } from './client';
import type { CreateFollowDto, CursorPageDto, DeleteFollowDto, FollowStateResDto, UserWithFollowStatusDto } from '@repo/dto';

const DEFAULT_FOLLOW_LIMIT = 10;

/** [GET] 한 사용자의 팔로워 목록(follower) 또는 팔로잉 목록(following). 커서 페이지네이션 */
export const getFollowUsers = async (type: 'follower' | 'following', userId: string, cursor?: string, limit = DEFAULT_FOLLOW_LIMIT) => {
  const { data } = await internalClient.get<CursorPageDto<UserWithFollowStatusDto>>(`/follow/${type}/${userId}`, { params: { limit, cursor } });
  return data;
};

/** [POST] 팔로우. 반영 직후의 상태(팔로우 여부, 상대의 팔로워 수, 내 팔로잉 수)를 돌려준다 */
export const addFollow = async (otherUserId: string): Promise<FollowStateResDto> => {
  const body: CreateFollowDto = { otherUserId };
  const { data } = await internalClient.post<FollowStateResDto>('/follow', body);
  return data;
};

/** [DELETE] 팔로우 취소. 반영 직후의 상태를 돌려준다 */
export const removeFollow = async (otherUserId: string): Promise<FollowStateResDto> => {
  const body: DeleteFollowDto = { otherUserId };
  const { data } = await internalClient.delete<FollowStateResDto>('/follow', { data: body });
  return data;
};
