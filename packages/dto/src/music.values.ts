/** 곡 등록 한 번에 받는 곡 수의 상한. 화면에서 고른 곡(검색 결과)만 등록하므로 넉넉하다 */
export const MUSICS_PER_REGISTER_MAX = 100;

export enum MusicProvider {
  APPLE = 'apple',
  ITUNES = 'itunes',
  YOUTUBE = 'youtube',
}
