import { internalClient } from './client';
import type {
  AddMusicsToPlaylistReqDto,
  AddMusicsToPlaylistResDto,
  GetAllPlaylistsResDto,
  GetPlaylistDetailResDto,
  PlaylistResDto,
  UpdateMusicsOrderOfPlaylistReqDto,
  UpdateTitlePlaylitReqDto,
} from '@repo/dto';

// 보관함 목록 가져오기 (미리보기)
export const getAllPlaylists = async (): Promise<GetAllPlaylistsResDto['playlists']> => {
  const { data } = await internalClient.get<GetAllPlaylistsResDto>('/playlist');
  return Array.isArray(data.playlists) ? data.playlists : [];
};

// 보관함 플레이리스트 하나 자세한 정보 가져오기 (상세보기)
export const getPlaylistDetail = async (playlistId: string): Promise<GetPlaylistDetailResDto> => {
  const { data } = await internalClient.get<GetPlaylistDetailResDto>(`/playlist/${playlistId}`);
  return data;
};

// 새로운 플리 추가
export const createNewPlaylist = async (): Promise<PlaylistResDto> => {
  const { data } = await internalClient.post<PlaylistResDto>('/playlist');
  return data;
};

// 플리 제목 수정
export const editTitleOfPlaylist = async (playlistId: string, dto: UpdateTitlePlaylitReqDto): Promise<void> => {
  await internalClient.patch(`/playlist/${playlistId}`, dto);
};

// 플리 삭제
export const deletePlaylist = async (playlistId: string): Promise<void> => {
  await internalClient.delete(`/playlist/${playlistId}`);
};

// 플리에 음악 추가
export const addMusicsToPlaylist = async (playlistId: string, dto: AddMusicsToPlaylistReqDto): Promise<AddMusicsToPlaylistResDto> => {
  const { data } = await internalClient.post<AddMusicsToPlaylistResDto>(`/playlist/${playlistId}/music`, dto);
  return data;
};

// 플리 음악 순서 변경
export const changeMusicOrderOfPlaylist = async (playlistId: string, dto: UpdateMusicsOrderOfPlaylistReqDto): Promise<void> => {
  await internalClient.put(`/playlist/${playlistId}/music`, dto);
};
