import { internalClient } from './client';
import type {
  AddMusicsToPlaylistReqDto,
  AddMusicsToPlaylistResDto,
  GetAllPlaylistsResDto,
  GetPlaylistDetailResDto,
  PlaylistResDto,
  UpdateMusicsOrderOfPlaylistReqDto,
  UpdateTitlePlaylistReqDto,
} from '@repo/dto';

/** [GET] 로그인한 사용자의 플레이리스트 목록(보관함). 곡은 담지 않은 미리보기다 */
export const getAllPlaylists = async (): Promise<GetAllPlaylistsResDto['playlists']> => {
  const { data } = await internalClient.get<GetAllPlaylistsResDto>('/playlist');
  return data.playlists;
};

/** [GET] 플레이리스트 상세(곡 목록 포함) */
export const getPlaylistDetail = async (playlistId: string): Promise<GetPlaylistDetailResDto> => {
  const { data } = await internalClient.get<GetPlaylistDetailResDto>(`/playlist/${playlistId}`);
  return data;
};

/** [POST] 새 비공개 플레이리스트 만들기 */
export const createPlaylist = async (): Promise<PlaylistResDto> => {
  const { data } = await internalClient.post<PlaylistResDto>('/playlist');
  return data;
};

/** [PATCH] 플레이리스트 제목 바꾸기 */
export const updatePlaylistTitle = async (playlistId: string, dto: UpdateTitlePlaylistReqDto): Promise<void> => {
  await internalClient.patch(`/playlist/${playlistId}`, dto);
};

/** [DELETE] 플레이리스트 삭제 */
export const deletePlaylist = async (playlistId: string): Promise<void> => {
  await internalClient.delete(`/playlist/${playlistId}`);
};

/** [POST] 플레이리스트 끝에 곡 추가. 서버가 저장한 곡(DB id 포함)을 돌려준다 */
export const addMusicsToPlaylist = async (playlistId: string, dto: AddMusicsToPlaylistReqDto): Promise<AddMusicsToPlaylistResDto> => {
  const { data } = await internalClient.post<AddMusicsToPlaylistResDto>(`/playlist/${playlistId}/music`, dto);
  return data;
};

/** [PUT] 플레이리스트의 곡 목록을 통째로 바꾼다(순서 바꾸기와 빼기). 남길 곡 id를 순서대로 보낸다 */
export const updatePlaylistMusics = async (playlistId: string, dto: UpdateMusicsOrderOfPlaylistReqDto): Promise<void> => {
  await internalClient.put(`/playlist/${playlistId}/music`, dto);
};
