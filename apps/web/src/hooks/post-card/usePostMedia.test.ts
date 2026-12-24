import type { TouchEvent } from 'react';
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

describe('usePostMedia — 손가락으로 넘기기', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  // 사진 폭 300px: 90px보다 더 밀어야 넘어간다
  const touchAt = (clientX: number) =>
    ({ touches: [{ clientX }], changedTouches: [{ clientX }], currentTarget: { offsetWidth: 300 } }) as unknown as TouchEvent<HTMLElement>;

  const swipe = (result: { current: ReturnType<typeof usePostMedia> }, from: number, to: number) => {
    act(() => result.current.swipeHandlers.onTouchStart(touchAt(from)));
    act(() => result.current.swipeHandlers.onTouchMove(touchAt(to)));
    act(() => result.current.swipeHandlers.onTouchEnd(touchAt(to)));
    act(() => jest.advanceTimersByTime(250));
  };

  it('폭의 30%보다 더 밀면 넘어가고, 덜 밀면 제자리로 돌아온다', () => {
    const { result } = renderHook(() => usePostMedia({ post }));

    swipe(result, 250, 170);
    expect(result.current.isCoverPage).toBe(true);
    expect(result.current.dragOffset).toBe(0);

    swipe(result, 250, 100);
    expect(result.current.activeMusic?.id).toBe('m1');
    expect(result.current.dragOffset).toBe(0);
    expect(result.current.isTransitioning).toBe(false);

    swipe(result, 50, 200);
    expect(result.current.isCoverPage).toBe(true);
  });

  it('처음에서 오른쪽으로, 마지막에서 왼쪽으로 밀면 끌리지도 넘어가지도 않는다', () => {
    const { result } = renderHook(() => usePostMedia({ post }));

    act(() => result.current.swipeHandlers.onTouchStart(touchAt(50)));
    act(() => result.current.swipeHandlers.onTouchMove(touchAt(250)));
    expect(result.current.dragOffset).toBe(0);
    act(() => result.current.swipeHandlers.onTouchEnd(touchAt(250)));
    act(() => jest.advanceTimersByTime(250));
    expect(result.current.isCoverPage).toBe(true);

    act(() => result.current.next());
    act(() => result.current.next());
    swipe(result, 250, 50);
    expect(result.current.activeMusic?.id).toBe('m2');
  });
});
