import { DEFAULT_IMAGES } from '@/constants';

import { itunesSongToMusic } from './itunesSongToMusic';

const track = { trackId: 1, trackName: '곡', artistName: '가수', previewUrl: 'https://audio.example/preview.m4a', trackTimeMillis: 1000 };

describe('itunesSongToMusic', () => {
  it('표지는 큰 크기 주소로 바꾼다', () => {
    const music = itunesSongToMusic({ ...track, artworkUrl100: 'https://is1-ssl.mzstatic.com/image/100x100bb.jpg' });

    expect(music.albumCoverUrl).toBe('https://is1-ssl.mzstatic.com/image/600x600bb.jpg');
  });

  it('표지가 없으면 앱의 기본 앨범 이미지를 쓴다(허용되지 않은 주소로 이미지가 깨지지 않게)', () => {
    expect(itunesSongToMusic(track).albumCoverUrl).toBe(DEFAULT_IMAGES.ALBUM);
  });
});
