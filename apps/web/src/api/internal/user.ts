import { internalClient } from './client';
import type { CursorPageDto, GetUserDto as Profile, SearchUserDto, UpdateProfileDto } from '@repo/dto';

/** [GET] 사용자 프로필 정보 요청 */
export const getUser = async (userId: string): Promise<Profile> => {
  const { data } = await internalClient.get<Profile>(`/user/${userId}`);
  return data;
};

/** [GET] 사용자 검색 (cursor 기반) */
export const searchUsers = async (q: string, cursor?: string, limit?: number) => {
  const { data } = await internalClient.get<CursorPageDto<SearchUserDto>>('/user/search', {
    params: { q, cursor, limit },
  });
  return data;
};

/** [PATCH] 프로필 수정. 서버는 고친 프로필을 돌려주지 않는다 */
export const updateProfile = async (profile: UpdateProfileDto): Promise<void> => {
  await internalClient.patch('/user', profile);
};
