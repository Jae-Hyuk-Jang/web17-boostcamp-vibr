import type { ItunesSongResult } from '@/services/api/itunes/searchSongs';
import type { MusicResponseDto as Music } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';
import { DEFAULT_IMAGES } from '@/constants';

const toHighResArtworkUrl = (artworkUrl100?: string): string => {
  // 표지가 없으면 앱의 기본 앨범 이미지를 쓴다. 이미지 주소는 next.config.js에 허용된 곳이어야 한다
  if (!artworkUrl100) {
    return DEFAULT_IMAGES.ALBUM;
  }
  return artworkUrl100.replace('100x100bb', '600x600bb');
};

/**
 * NOTE:
 * - iTunes(APPLE) provider에서는 `trackUri` 필드에 previewUrl(30초 미리듣기 URL)을 저장합니다.
 * - 실제 음원 재생(전체 재생)은 별도 설계가 필요하므로, 지금 단계에서는 preview 기준으로 통일합니다.
 */
export const itunesSongToMusic = (track: ItunesSongResult): Music => {
  return {
    id: track.trackId.toString(),
    provider: MusicProvider.ITUNES,
    trackUri: track.previewUrl ?? '',

    albumCoverUrl: toHighResArtworkUrl(track.artworkUrl100),
    title: track.trackName,
    artistName: track.artistName,
    durationMs: track.trackTimeMillis ?? 0,
  };
};
