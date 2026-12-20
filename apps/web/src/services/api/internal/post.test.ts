import type { MusicRequestDto } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';

import { internalClient } from './client';
import { createPost } from './post';

const music: MusicRequestDto = {
  title: '곡1',
  artistName: '가수1',
  albumCoverUrl: 'c',
  trackUri: 'u',
  provider: MusicProvider.ITUNES,
  durationMs: 1000,
};

describe('createPost', () => {
  const post = jest.spyOn(internalClient, 'post').mockResolvedValue({ data: undefined });
  /** 보낸 multipart 본문 */
  const sentForm = () => post.mock.calls[0]![1] as FormData;

  beforeEach(() => post.mockClear());

  it('본문과 곡 목록(JSON 문자열), 표지 파일을 multipart로 보낸다', async () => {
    const cover = new File(['a'], 'a.png', { type: 'image/png' });

    await createPost({ content: '좋은 노래', musics: [music], cover });

    expect(post.mock.calls[0]![0]).toBe('/post');
    expect(sentForm().get('content')).toBe('좋은 노래');
    expect(JSON.parse(sentForm().get('musics') as string)).toEqual([music]);
    expect(sentForm().get('coverImgUrl')).toBe(cover);
  });

  it('표지를 고르지 않으면 표지 파일을 보내지 않는다', async () => {
    await createPost({ content: '', musics: [music], cover: null });

    expect(sentForm().has('coverImgUrl')).toBe(false);
  });
});
