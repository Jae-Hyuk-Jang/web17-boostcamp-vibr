import { act, renderHook } from '@testing-library/react';
import type { MusicResponseDto as Music, PostResponseDto as Post } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';

import { usePostMedia } from './usePostMedia';
import { DEFAULT_IMAGES } from '@/constants';

const song = (id: string, albumCoverUrl: string): Music => ({
  id,
  trackUri: `uri-${id}`,
  provider: MusicProvider.ITUNES,
  albumCoverUrl,
  title: `Song ${id}`,
  artistName: 'Artist',
  durationMs: 200000,
});

const post = { coverImgUrl: 'https://example.com/post.jpg', musics: [song('m1', 'https://example.com/m1.jpg'), song('m2', '')] } as unknown as Post;

describe('usePostMedia — 보이는 표지', () => {
  it('처음에는 게시글 표지, 넘기면 그 곡의 표지를 보여 주고, 곡 표지가 비어 있으면 기본 이미지를 쓴다', () => {
    const { result } = renderHook(() => usePostMedia({ post }));
    expect(result.current.activeMusic).toBeNull();
    expect(result.current.coverUrl).toBe('https://example.com/post.jpg');

    act(() => result.current.next());
    expect(result.current.activeMusic?.id).toBe('m1');
    expect(result.current.coverUrl).toBe('https://example.com/m1.jpg');

    act(() => result.current.next());
    expect(result.current.activeMusic?.id).toBe('m2');
    expect(result.current.coverUrl).toBe(DEFAULT_IMAGES.ALBUM);

    // 마지막에서 더 넘기지 않는다
    act(() => result.current.next());
    expect(result.current.activeMusic?.id).toBe('m2');
  });
});
