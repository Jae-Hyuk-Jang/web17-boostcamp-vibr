import type { MusicRequestDto, MusicResponseDto as Music } from '@repo/dto';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * 서버에 보낼 곡(글쓰기, 보관함에 담기). 받는 쪽이 아는 필드만 보낸다(모르는 필드가 있으면 요청이 거절된다).
 * 검색 결과의 id(iTunes 트랙 번호, YouTube 영상 id)는 DB의 곡 id가 아니라서 빼고 보낸다.
 * 서버는 id가 있으면 그 곡을 쓰고, 없으면 새로 등록한다.
 */
export const musicToRequestDto = (m: Music): MusicRequestDto => ({
  id: UUID_PATTERN.test(m.id) ? m.id : undefined,
  title: m.title,
  artistName: m.artistName,
  albumCoverUrl: m.albumCoverUrl,
  trackUri: m.trackUri,
  provider: m.provider,
  durationMs: m.durationMs,
});
