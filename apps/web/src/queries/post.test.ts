import { act, renderHook } from '@testing-library/react';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import type { PostResponseDto as Post } from '@repo/dto';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import { feedKeys, playlistKeys, postKeys, profileKeys } from '@/queryKeys';
import { useCreatePost, useDeletePost, useUpdatePostContent } from './post';

jest.mock('@/api/internal/post', () => ({
  createPost: jest.fn(),
  deletePost: jest.fn(),
  updatePost: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const api = jest.requireMock('@/api/internal/post') as {
  createPost: jest.Mock;
  deletePost: jest.Mock;
  updatePost: jest.Mock;
};
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

const POST_ID = 'post-1';
const PLAYLIST_ID = 'pl-1';

const post: Post = {
  id: POST_ID,
  author: { id: 'user-1', nickname: '작성자', profileImgUrl: null },
  playlist: { id: PLAYLIST_ID, title: '플레이리스트', coverImageUrls: [], tracksCount: 0 },
  coverImgUrl: '',
  musics: [],
  content: '옛 소개 글',
  likeCount: 0,
  commentCount: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  isEdited: false,
  isLiked: false,
};

/** 게시글(공개 플레이리스트)이 보이는 화면의 캐시. 이름은 테스트 결과를 읽기 쉽게 하려는 것 */
const RELATED_CACHES: Record<string, QueryKey> = {
  '보관함 목록': playlistKeys.mine(),
  '연결된 플레이리스트 상세': playlistKeys.detail(PLAYLIST_ID),
  '다른 플레이리스트 상세': playlistKeys.detail('pl-other'),
  '게시글 상세': postKeys.detail(POST_ID),
  '피드 선반': feedKeys.shelves(),
  '프로필 그리드': profileKeys.grid('user-1'),
  '프로필 게시물 피드': profileKeys.postsFeed('user-1'),
};

const seedCaches = (queryClient: QueryClient) => {
  Object.values(RELATED_CACHES).forEach((queryKey) => queryClient.setQueryData(queryKey, { seeded: true }));
  queryClient.setQueryData<Post>(postKeys.detail(POST_ID), post);
};

const invalidatedCaches = (queryClient: QueryClient) =>
  Object.entries(RELATED_CACHES)
    .filter(([, queryKey]) => queryClient.getQueryState(queryKey)?.isInvalidated)
    .map(([name]) => name);

const contentOf = (queryClient: QueryClient) => queryClient.getQueryData<Post>(postKeys.detail(POST_ID))?.content;

const setup = <T>(useHook: () => T) => {
  const queryClient = createTestQueryClient();
  seedCaches(queryClient);
  const { result } = renderHook(useHook, { wrapper: createQueryClientWrapper(queryClient) });
  return { queryClient, result };
};

describe('게시글 변경 훅 — 바꾼 뒤 갱신되는 캐시', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('[경우 1] 글을 쓰면 보관함 목록도 갱신한다(글쓰기는 공개 플레이리스트를 만든다)', async () => {
    api.createPost.mockResolvedValue(undefined);
    const { queryClient, result } = setup(useCreatePost);
    const formData = new FormData();

    await act(() => result.current.mutateAsync(formData));

    expect(api.createPost).toHaveBeenCalledWith(formData);
    expect(invalidatedCaches(queryClient)).toEqual(['보관함 목록', '게시글 상세', '피드 선반', '프로필 그리드', '프로필 게시물 피드']);
  });

  it('[경우 3] 본문을 고치면 게시글 상세에 바로 반영하고, 연결된 플레이리스트 상세(소개 글)도 갱신한다', async () => {
    api.updatePost.mockResolvedValue(undefined);
    const { queryClient, result } = setup(useUpdatePostContent);

    await act(() => result.current.mutateAsync({ postId: POST_ID, playlistId: PLAYLIST_ID, content: '새 소개 글' }));

    expect(api.updatePost).toHaveBeenCalledWith(POST_ID, { content: '새 소개 글' });
    expect(contentOf(queryClient)).toBe('새 소개 글');
    expect(invalidatedCaches(queryClient)).toEqual([
      '보관함 목록',
      '연결된 플레이리스트 상세',
      '게시글 상세',
      '피드 선반',
      '프로필 그리드',
      '프로필 게시물 피드',
    ]);
  });

  it('본문 수정이 실패하면 캐시를 그대로 두고 한 번 알린다', async () => {
    api.updatePost.mockRejectedValue(new Error('fail'));
    const { queryClient, result } = setup(useUpdatePostContent);

    await act(() => result.current.mutateAsync({ postId: POST_ID, playlistId: PLAYLIST_ID, content: '새 소개 글' }).catch(() => undefined));

    expect(contentOf(queryClient)).toBe('옛 소개 글');
    expect(invalidatedCaches(queryClient)).toEqual([]);
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith('게시글을 수정하지 못했습니다.');
  });

  it('[경우 4] 게시글을 지우면(비공개 전환) 프로필 그리드와 보관함, 연결된 플레이리스트 상세(공개 상태)도 갱신한다', async () => {
    api.deletePost.mockResolvedValue(undefined);
    const { queryClient, result } = setup(useDeletePost);

    await act(() => result.current.mutateAsync({ postId: POST_ID, playlistId: PLAYLIST_ID }));

    expect(api.deletePost).toHaveBeenCalledWith(POST_ID);
    expect(invalidatedCaches(queryClient)).toEqual([
      '보관함 목록',
      '연결된 플레이리스트 상세',
      '게시글 상세',
      '피드 선반',
      '프로필 그리드',
      '프로필 게시물 피드',
    ]);
  });
});
