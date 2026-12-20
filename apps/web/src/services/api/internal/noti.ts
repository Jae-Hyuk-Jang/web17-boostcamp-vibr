import type { NotiResponseDto } from '@repo/dto';
import { internalClient } from './client';

export async function getNotis() {
  const { data } = await internalClient.get<NotiResponseDto[]>('/noti');
  return data;
}

export async function markNotiRead(notiId: string) {
  await internalClient.patch(`/noti/${notiId}`);
}

export async function markAllNotiRead() {
  await internalClient.patch('/noti');
}

export async function deleteAllNotis() {
  await internalClient.delete('/noti');
}
