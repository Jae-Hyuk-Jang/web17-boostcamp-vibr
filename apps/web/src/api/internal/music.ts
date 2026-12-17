import { internalClient } from './client';
import type { CreateMusicsReqDto, MusicResponseDto } from '@repo/dto';

/** [POST] 곡 여러 개 등록. 받은 순서대로 등록된 곡(DB id)을 돌려준다. 이미 있는 곡은 그 곡을 준다 */
export const createMusics = async (dto: CreateMusicsReqDto): Promise<MusicResponseDto[]> => {
  const { data } = await internalClient.post<MusicResponseDto[]>('/music', dto);
  return data;
};
