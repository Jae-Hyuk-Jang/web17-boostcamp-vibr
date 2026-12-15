import type { UserDto } from '@repo/dto';
import { internalClient } from './client';

export async function authMe() {
  const { data } = await internalClient.get<UserDto>('/user/me');
  return data;
}

export async function tmpLogin(userId: string) {
  const { data } = await internalClient.post<{ appJwt: string }>('/auth/login/tmp', { id: userId });
  return data.appJwt;
}
