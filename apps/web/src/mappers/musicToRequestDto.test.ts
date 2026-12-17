import type { MusicResponseDto as Music } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';

import { musicToRequestDto } from './musicToRequestDto';

const music = (id: string): Music => ({
  id,
  title: '곡',
  artistName: '가수',
  albumCoverUrl: 'https://is1-ssl.mzstatic.com/image/600x600bb.jpg',
  trackUri: 'https://audio.example/preview.m4a',
  provider: MusicProvider.ITUNES,
  durationMs: 1000,
});

describe('musicToRequestDto', () => {
  it('DB에 있는 곡은 id와 함께 보낸다', () => {
    const id = '019be163-4b37-76ad-aeb3-6986a3489de6';

    expect(musicToRequestDto(music(id))).toEqual({ ...music(id), id });
  });

  it('검색 결과의 id(iTunes 트랙 번호, YouTube 영상 id)는 빼고 보낸다', () => {
    expect(musicToRequestDto(music('1440818839')).id).toBeUndefined();
    expect(musicToRequestDto(music('dQw4w9WgXcQ')).id).toBeUndefined();
  });

  it('서버가 모르는 필드는 보내지 않는다', () => {
    const withExtra = { ...music('1440818839'), addedAt: '2026-12-17' } as Music;

    expect(musicToRequestDto(withExtra)).not.toHaveProperty('addedAt');
  });
});
