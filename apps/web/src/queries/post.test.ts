import { act, renderHook, waitFor } from '@testing-library/react';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import type { PostResponseDto as Post } from '@repo/dto';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import { feedKeys, playlistKeys, postKeys, profileKeys } from '@/queryKeys';
import {
  useCreateComment,
  useCreatePost,
  useDeletePost,
  usePostCacheSync,
  usePostComments,
  useLikedUsers,
  usePostDetail,
  useTogglePostLike,
  useUpdatePostContent,
  type PostComment,
} from './post';

jest.mock('@/api/internal/post', () => ({
  getPostDetail: jest.fn(),
  createPost: jest.fn(),
  deletePost: jest.fn(),
  updatePost: jest.fn(),
}));

jest.mock('@/api/internal/like', () => ({
  addLike: jest.fn(),
  removeLike: jest.fn(),
  getLikedUsers: jest.fn(),
}));

jest.mock('@/api/internal/comment', () => ({
  getComments: jest.fn(),
  createComment: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const api = jest.requireMock('@/api/internal/post') as {
  getPostDetail: jest.Mock;
  createPost: jest.Mock;
  deletePost: jest.Mock;
  updatePost: jest.Mock;
};
const likeApi = jest.requireMock('@/api/internal/like') as { addLike: jest.Mock; removeLike: jest.Mock; getLikedUsers: jest.Mock };
const commentApi = jest.requireMock('@/api/internal/comment') as { getComments: jest.Mock; createComment: jest.Mock };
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
  '좋아요한 사람 목록': postKeys.likedUsers(POST_ID),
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

const detailOf = (queryClient: QueryClient) => queryClient.getQueryData<Post>(postKeys.detail(POST_ID));
const contentOf = (queryClient: QueryClient) => detailOf(queryClient)?.content;
const commentsOf = (queryClient: QueryClient) => queryClient.getQueryData<PostComment[]>(postKeys.comments(POST_ID));

const author = { id: 'me', nickname: '나', profileImgUrl: null };
const comment = (id: string): PostComment => ({ id, content: `댓글 ${id}`, createdAt: '2026-01-01T00:00:00.000Z', author });

/** 좋아요 API가 돌려주는, 반영된 직후의 좋아요 상태 */
const likeState = (isLiked: boolean, likeCount: number) => ({ postId: POST_ID, isLiked, likeCount });

/** 서버가 상태 코드와 함께 거절한 오류(axios 오류 모양) */
const httpError = (status: number) =>
  Object.assign(new Error(`Request failed with status code ${status}`), { isAxiosError: true, response: { status } });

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

describe('좋아요 — 게시글 상세 캐시에 먼저 반영하고, 요청이 끝나면 서버 값으로 맞춘다', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('[경우 5] 좋아요를 누르면 게시글 상세에 바로 반영하고, 숫자를 보여 주는 프로필 그리드와 좋아요한 사람 목록을 갱신한다', async () => {
    likeApi.addLike.mockResolvedValue(likeState(true, 1));
    const { queryClient, result } = setup(() => useTogglePostLike(POST_ID));

    act(() => result.current.toggleLike());

    await waitFor(() => expect(invalidatedCaches(queryClient)).toEqual(['좋아요한 사람 목록', '프로필 그리드']));
    expect(likeApi.addLike).toHaveBeenCalledWith({ postId: POST_ID });
    expect(detailOf(queryClient)).toMatchObject({ isLiked: true, likeCount: 1 });
  });

  it('응답 전에는 먼저 계산한 값(+1)을 보여 주고, 응답이 오면 서버가 돌려준 값으로 맞춘다(그 사이 다른 사람의 좋아요 포함)', async () => {
    let resolveLike: (state: ReturnType<typeof likeState>) => void = () => undefined;
    likeApi.addLike.mockReturnValue(
      new Promise((resolve) => {
        resolveLike = resolve;
      }),
    );
    const { queryClient, result } = setup(() => useTogglePostLike(POST_ID));
    queryClient.setQueryData<Post>(postKeys.detail(POST_ID), { ...post, isLiked: false, likeCount: 3, commentCount: 2 });

    act(() => result.current.toggleLike());
    await waitFor(() => expect(detailOf(queryClient)).toMatchObject({ isLiked: true, likeCount: 4 }));

    // 내가 보고 있는 동안 다른 사람 둘이 좋아요를 눌러, 서버의 수는 6이다
    await act(async () => {
      resolveLike(likeState(true, 6));
    });

    await waitFor(() => expect(detailOf(queryClient)).toMatchObject({ isLiked: true, likeCount: 6 }));
    // 좋아요 상태만 맞추고 다른 값은 건드리지 않는다
    expect(detailOf(queryClient)).toMatchObject({ commentCount: 2, content: post.content });
    expect(api.getPostDetail).not.toHaveBeenCalled();
  });

  it('이미 누른 좋아요를 다시 누르면 취소 요청을 보내고, 서버가 돌려준 수로 맞춘다', async () => {
    likeApi.removeLike.mockResolvedValue(likeState(false, 2));
    const { queryClient, result } = setup(() => useTogglePostLike(POST_ID));
    queryClient.setQueryData<Post>(postKeys.detail(POST_ID), { ...post, isLiked: true, likeCount: 3 });

    act(() => result.current.toggleLike());

    await waitFor(() => expect(likeApi.removeLike).toHaveBeenCalledWith(POST_ID));
    expect(likeApi.addLike).not.toHaveBeenCalled();
    await waitFor(() => expect(invalidatedCaches(queryClient)).toEqual(['좋아요한 사람 목록', '프로필 그리드']));
    expect(detailOf(queryClient)).toMatchObject({ isLiked: false, likeCount: 2 });
  });

  it('요청을 기다리는 동안 시작된 상세 조회가 옛 값을 들고 늦게 끝나도, 응답으로 맞춘 값을 덮지 않는다', async () => {
    let resolveLike: (state: ReturnType<typeof likeState>) => void = () => undefined;
    likeApi.addLike.mockReturnValue(
      new Promise((resolve) => {
        resolveLike = resolve;
      }),
    );
    let resolveDetail: (detail: Post) => void = () => undefined;
    api.getPostDetail.mockReturnValue(
      new Promise((resolve) => {
        resolveDetail = resolve;
      }),
    );
    const { queryClient, result } = setup(() => useTogglePostLike(POST_ID));

    act(() => result.current.toggleLike());
    await waitFor(() => expect(likeApi.addLike).toHaveBeenCalledTimes(1));
    // 좋아요 요청이 서버에 닿기 전의 값을 읽어 가는 상세 조회(창 포커스 때 다시 받기 등)
    void queryClient
      .fetchQuery({ queryKey: postKeys.detail(POST_ID), queryFn: () => api.getPostDetail(POST_ID) as Promise<Post>, staleTime: 0 })
      .catch(() => undefined);
    await waitFor(() => expect(api.getPostDetail).toHaveBeenCalledTimes(1));

    await act(async () => {
      resolveLike(likeState(true, 1));
    });
    await waitFor(() => expect(invalidatedCaches(queryClient)).toEqual(['좋아요한 사람 목록', '프로필 그리드']));
    await act(async () => {
      resolveDetail({ ...post, isLiked: false, likeCount: 0 });
    });

    expect(detailOf(queryClient)).toMatchObject({ isLiked: true, likeCount: 1 });
  });

  it('다른 탭·기기에서 이미 좋아요한 게시글이면(409) 실패로 보지 않고, 좋아요 상태를 두고 상세를 다시 받아 수를 맞춘다', async () => {
    likeApi.addLike.mockRejectedValue(httpError(409));
    // 서버에는 이미 좋아요가 반영돼 있고, 수는 5다
    api.getPostDetail.mockResolvedValue({ ...post, isLiked: true, likeCount: 5 });
    const { queryClient, result } = setup(() => useTogglePostLike(POST_ID));
    queryClient.setQueryData<Post>(postKeys.detail(POST_ID), { ...post, isLiked: false, likeCount: 3 });

    act(() => result.current.toggleLike());

    await waitFor(() => expect(detailOf(queryClient)).toMatchObject({ isLiked: true, likeCount: 5 }));
    expect(api.getPostDetail).toHaveBeenCalledWith(POST_ID);
    expect(toast.error).not.toHaveBeenCalled();
    expect(invalidatedCaches(queryClient)).toEqual(['좋아요한 사람 목록', '프로필 그리드']);
  });

  it('다른 탭·기기에서 이미 취소한 좋아요면(404) 실패로 보지 않고, 취소 상태를 두고 상세를 다시 받아 수를 맞춘다', async () => {
    likeApi.removeLike.mockRejectedValue(httpError(404));
    api.getPostDetail.mockResolvedValue({ ...post, isLiked: false, likeCount: 1 });
    const { queryClient, result } = setup(() => useTogglePostLike(POST_ID));
    queryClient.setQueryData<Post>(postKeys.detail(POST_ID), { ...post, isLiked: true, likeCount: 3 });

    act(() => result.current.toggleLike());

    await waitFor(() => expect(detailOf(queryClient)).toMatchObject({ isLiked: false, likeCount: 1 }));
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('이미 그 상태(409)인데 상세를 다시 받지 못해도, 먼저 반영한 값을 두고 알리지 않는다', async () => {
    likeApi.addLike.mockRejectedValue(httpError(409));
    api.getPostDetail.mockRejectedValue(new Error('network error'));
    const { queryClient, result } = setup(() => useTogglePostLike(POST_ID));
    queryClient.setQueryData<Post>(postKeys.detail(POST_ID), { ...post, isLiked: false, likeCount: 3 });

    act(() => result.current.toggleLike());

    await waitFor(() => expect(api.getPostDetail).toHaveBeenCalledTimes(1));
    await act(async () => undefined);
    expect(detailOf(queryClient)).toMatchObject({ isLiked: true, likeCount: 4 });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('반대 방향의 거절(좋아요에 404, 취소에 409)은 이미 그 상태가 아니므로 실패로 처리해 되돌린다', async () => {
    likeApi.addLike.mockRejectedValue(httpError(404));
    const { queryClient, result } = setup(() => useTogglePostLike(POST_ID));

    act(() => result.current.toggleLike());

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('좋아요를 반영하지 못했습니다.'));
    expect(detailOf(queryClient)).toMatchObject({ isLiked: false, likeCount: 0 });
    expect(api.getPostDetail).not.toHaveBeenCalled();
  });

  it('좋아요가 실패하면 좋아요 상태만 되돌리고(그 사이 바뀐 댓글 수는 둔다) 한 번 알린다', async () => {
    let rejectLike: (error: Error) => void = () => undefined;
    likeApi.addLike.mockReturnValue(
      new Promise((_resolve, reject) => {
        rejectLike = reject;
      }),
    );
    const { queryClient, result } = setup(() => useTogglePostLike(POST_ID));

    act(() => result.current.toggleLike());
    await waitFor(() => expect(detailOf(queryClient)?.isLiked).toBe(true));
    // 응답을 기다리는 동안 댓글 폴링이 댓글 수를 고친다
    queryClient.setQueryData<Post>(postKeys.detail(POST_ID), (prev) => (prev ? { ...prev, commentCount: 4 } : prev));

    await act(async () => {
      rejectLike(new Error('fail'));
    });

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('좋아요를 반영하지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(detailOf(queryClient)).toMatchObject({ isLiked: false, likeCount: 0, commentCount: 4 });
    expect(invalidatedCaches(queryClient)).toEqual([]);
  });

  it('같은 게시글의 좋아요 요청이 진행 중이면 다른 화면(카드·모달)에서 눌러도 무시하고, 두 화면 모두 진행 중으로 보인다', async () => {
    let resolveLike: (state: ReturnType<typeof likeState>) => void = () => undefined;
    likeApi.addLike.mockReturnValue(
      new Promise((resolve) => {
        resolveLike = resolve;
      }),
    );
    const queryClient = createTestQueryClient();
    seedCaches(queryClient);
    const wrapper = createQueryClientWrapper(queryClient);
    const card = renderHook(() => useTogglePostLike(POST_ID), { wrapper });
    const modal = renderHook(() => useTogglePostLike(POST_ID), { wrapper });

    act(() => {
      card.result.current.toggleLike();
      modal.result.current.toggleLike(); // 같은 틱, 다른 화면
    });

    await waitFor(() => expect(modal.result.current.isPending).toBe(true));
    expect(card.result.current.isPending).toBe(true);
    await waitFor(() => expect(likeApi.addLike).toHaveBeenCalledTimes(1));
    expect(likeApi.removeLike).not.toHaveBeenCalled();

    await act(async () => {
      resolveLike(likeState(true, 1));
    });
    await waitFor(() => expect(card.result.current.isPending).toBe(false));
    expect(modal.result.current.isPending).toBe(false);
    expect(detailOf(queryClient)).toMatchObject({ isLiked: true, likeCount: 1 });
  });

  it('다른 게시글의 좋아요는 막지 않는다', async () => {
    likeApi.addLike.mockReturnValue(new Promise(() => undefined));
    const queryClient = createTestQueryClient();
    seedCaches(queryClient);
    queryClient.setQueryData<Post>(postKeys.detail('post-2'), { ...post, id: 'post-2' });
    const wrapper = createQueryClientWrapper(queryClient);
    const first = renderHook(() => useTogglePostLike(POST_ID), { wrapper });
    const second = renderHook(() => useTogglePostLike('post-2'), { wrapper });

    act(() => {
      first.result.current.toggleLike();
      second.result.current.toggleLike();
    });

    await waitFor(() => expect(likeApi.addLike).toHaveBeenCalledTimes(2));
    expect(likeApi.addLike).toHaveBeenCalledWith({ postId: 'post-2' });
  });

  it('게시글 상세 캐시가 없으면 요청을 보내지 않는다(무엇을 반대로 바꿀지 모르므로)', async () => {
    const { result } = renderHook(() => useTogglePostLike(POST_ID), { wrapper: createQueryClientWrapper() });

    act(() => result.current.toggleLike());

    await act(async () => undefined);
    expect(likeApi.addLike).not.toHaveBeenCalled();
    expect(likeApi.removeLike).not.toHaveBeenCalled();
  });
});

describe('댓글 — 목록과 게시글 상세의 댓글 수를 함께 맞춘다', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('[경우 5] 댓글을 달면 목록과 게시글 상세의 댓글 수에 바로 반영하고, 숫자를 보여 주는 프로필 그리드를 갱신한다', async () => {
    commentApi.createComment.mockResolvedValue({ id: 'c-server', message: 'ok' });
    const { queryClient, result } = setup(useCreateComment);
    queryClient.setQueryData<PostComment[]>(postKeys.comments(POST_ID), []);

    await act(() => result.current.mutateAsync({ postId: POST_ID, content: '좋은 곡', author }));

    expect(commentApi.createComment).toHaveBeenCalledWith({ postId: POST_ID, content: '좋은 곡' });
    expect(commentsOf(queryClient)).toEqual([expect.objectContaining({ id: 'c-server', content: '좋은 곡', author })]);
    expect(detailOf(queryClient)?.commentCount).toBe(1);
    expect(invalidatedCaches(queryClient)).toEqual(['프로필 그리드']);
  });

  it('댓글 등록이 실패하면 넣었던 댓글만 빼고 댓글 수도 되돌리며 한 번 알린다', async () => {
    commentApi.createComment.mockRejectedValue(new Error('fail'));
    const { queryClient, result } = setup(useCreateComment);
    queryClient.setQueryData<PostComment[]>(postKeys.comments(POST_ID), [comment('c1')]);
    queryClient.setQueryData<Post>(postKeys.detail(POST_ID), { ...post, commentCount: 1 });

    await act(() => result.current.mutateAsync({ postId: POST_ID, content: '실패할 댓글', author }).catch(() => undefined));

    expect(commentsOf(queryClient)).toEqual([comment('c1')]);
    expect(detailOf(queryClient)?.commentCount).toBe(1);
    expect(invalidatedCaches(queryClient)).toEqual([]);
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith('댓글을 등록하지 못했습니다.');
  });

  it('댓글 목록을 받아 오면 게시글 상세의 댓글 수를 목록 길이에 맞추고, 조회가 실패하면 그대로 둔다', async () => {
    commentApi.getComments.mockResolvedValueOnce({ comments: [comment('c1'), comment('c2')] });
    const queryClient = createTestQueryClient();
    queryClient.setQueryData<Post>(postKeys.detail(POST_ID), { ...post, commentCount: 5 });
    const { result } = renderHook(() => usePostComments(POST_ID, { enabled: true, refetchInterval: () => false }), {
      wrapper: createQueryClientWrapper(queryClient),
    });

    await waitFor(() => expect(result.current.data).toHaveLength(2));
    expect(detailOf(queryClient)?.commentCount).toBe(2);

    commentApi.getComments.mockRejectedValueOnce(new Error('fail'));
    await act(() => result.current.refetch());
    expect(detailOf(queryClient)?.commentCount).toBe(2);
  });

  it('댓글을 다는 동안 취소된 옛 목록 조회가 늦게 끝나도, 댓글 수를 옛 값으로 덮지 않는다', async () => {
    let resolveOldList: (res: { comments: PostComment[] }) => void = () => undefined;
    commentApi.getComments.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveOldList = resolve;
      }),
    );
    commentApi.createComment.mockResolvedValue({ id: 'c-new', message: 'ok' });
    const queryClient = createTestQueryClient();
    queryClient.setQueryData<Post>(postKeys.detail(POST_ID), { ...post, commentCount: 0 });
    // 받은 지 오래된 목록이라, 구독하면 바로 다시 받는다
    queryClient.setQueryData<PostComment[]>(postKeys.comments(POST_ID), [], { updatedAt: 0 });
    const wrapper = createQueryClientWrapper(queryClient);
    // 열려 있는 상세 모달처럼 목록을 구독해, 다시 받기가 진행 중인 상태를 만든다
    renderHook(() => usePostComments(POST_ID, { enabled: true, refetchInterval: () => false }), { wrapper });
    await waitFor(() => expect(commentApi.getComments).toHaveBeenCalledTimes(1));
    const { result } = renderHook(useCreateComment, { wrapper });

    await act(() => result.current.mutateAsync({ postId: POST_ID, content: '새 댓글', author }));
    await act(async () => {
      resolveOldList({ comments: [] });
    });

    expect(commentsOf(queryClient)).toHaveLength(1);
    expect(detailOf(queryClient)?.commentCount).toBe(1);
  });
});

describe('좋아요한 사람 목록 — 열 때마다 새로 받고, 받은 목록은 다시 받기가 실패해도 보여 준다', () => {
  const likedUser = (id: string) => ({ id, nickname: `사용자 ${id}`, profileImgUrl: null });

  /** 목록을 여닫는 것은 enabled로 흉내 낸다. 캐시는 비운 채로 시작한다 */
  const setupLikedUsers = (isOpenAtFirst: boolean) => {
    const queryClient = createTestQueryClient();
    const view = renderHook(({ isOpen }: { isOpen: boolean }) => useLikedUsers(POST_ID, isOpen), {
      wrapper: createQueryClientWrapper(queryClient),
      initialProps: { isOpen: isOpenAtFirst },
    });
    return { queryClient, ...view };
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('목록을 열기 전에는 받아 오지 않고, 열면 받아 온다', async () => {
    likeApi.getLikedUsers.mockResolvedValue([likedUser('a')]);
    const { result, rerender } = setupLikedUsers(false);

    expect(likeApi.getLikedUsers).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ users: [], isLoading: false, errorMsg: null });

    rerender({ isOpen: true });

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.users).toEqual([likedUser('a')]));
    expect(likeApi.getLikedUsers).toHaveBeenCalledWith(POST_ID);
    expect(result.current).toMatchObject({ isLoading: false, errorMsg: null });
  });

  it('닫았다 다시 열면 지난 목록을 바로 보여 주면서 새로 받는다(그 사이 다른 사람이 누른 좋아요가 보인다)', async () => {
    likeApi.getLikedUsers.mockResolvedValueOnce([likedUser('a')]).mockResolvedValueOnce([likedUser('a'), likedUser('b')]);
    const { result, rerender } = setupLikedUsers(true);
    await waitFor(() => expect(result.current.users).toEqual([likedUser('a')]));

    rerender({ isOpen: false });
    rerender({ isOpen: true });

    expect(result.current).toMatchObject({ users: [likedUser('a')], isLoading: false });
    await waitFor(() => expect(result.current.users).toEqual([likedUser('a'), likedUser('b')]));
    expect(likeApi.getLikedUsers).toHaveBeenCalledTimes(2);
  });

  it('받아 오지 못하면 오류 문구를 주고, 다시 시도하면 받는 동안 로딩으로 바꾼 뒤 목록을 보여 준다', async () => {
    likeApi.getLikedUsers.mockRejectedValueOnce(new Error('network'));
    const { result } = setupLikedUsers(true);
    await waitFor(() => expect(result.current.errorMsg).toBe('좋아요 목록을 불러오지 못했습니다.'));
    expect(result.current).toMatchObject({ users: [], isLoading: false });

    let resolveRetry: (users: unknown[]) => void = () => {};
    likeApi.getLikedUsers.mockReturnValueOnce(new Promise((resolve) => (resolveRetry = resolve)));
    act(() => result.current.refetch());

    await waitFor(() => expect(result.current).toMatchObject({ isLoading: true, errorMsg: null }));

    await act(async () => resolveRetry([likedUser('a')]));
    await waitFor(() => expect(result.current).toMatchObject({ users: [likedUser('a')], isLoading: false, errorMsg: null }));
  });

  it('이미 보여 주던 목록이 있으면, 다시 받기가 실패해도 오류로 바꾸지 않고 그 목록을 보여 준다', async () => {
    likeApi.getLikedUsers.mockResolvedValueOnce([likedUser('a')]).mockRejectedValueOnce(new Error('network'));
    const { result, rerender } = setupLikedUsers(true);
    await waitFor(() => expect(result.current.users).toEqual([likedUser('a')]));

    rerender({ isOpen: false });
    rerender({ isOpen: true });

    await waitFor(() => expect(likeApi.getLikedUsers).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current).toMatchObject({ users: [likedUser('a')], errorMsg: null });
  });

  it('목록이 열려 있는 동안 좋아요가 바뀌면 목록을 다시 받는다', async () => {
    likeApi.getLikedUsers.mockResolvedValueOnce([]).mockResolvedValueOnce([likedUser('me')]);
    likeApi.addLike.mockResolvedValue(likeState(true, 1));
    const queryClient = createTestQueryClient();
    queryClient.setQueryData<Post>(postKeys.detail(POST_ID), post);
    const { result } = renderHook(() => ({ list: useLikedUsers(POST_ID, true), like: useTogglePostLike(POST_ID) }), {
      wrapper: createQueryClientWrapper(queryClient),
    });
    await waitFor(() => expect(likeApi.getLikedUsers).toHaveBeenCalledTimes(1));

    act(() => result.current.like.toggleLike());

    await waitFor(() => expect(result.current.list.users).toEqual([likedUser('me')]));
    expect(likeApi.getLikedUsers).toHaveBeenCalledTimes(2);
  });
});

describe('게시글 상세 읽기', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('usePostDetail — 게시글 상세 재요청 특성화·계약 테스트 (#139)', () => {
    it('카드가 캐시를 채워 둔 게시글이면 받아 오지 않고 그 값을 바로 보여 준다(카드에서 모달을 여는 경로)', () => {
      const queryClient = createTestQueryClient();
      const wrapper = createQueryClientWrapper(queryClient);
      renderHook(() => usePostCacheSync(POST_ID, post), { wrapper });

      const { result } = renderHook(() => usePostDetail({ enabled: true, postId: POST_ID }), { wrapper });

      expect(result.current.post).toEqual(post);
      expect(result.current.isLoading).toBe(false);
      expect(api.getPostDetail).not.toHaveBeenCalled();
    });

    it('캐시의 게시글이 오래됐으면(60초) 그 값을 보여 주면서 새로 받아 온다', async () => {
      const queryClient = createTestQueryClient();
      queryClient.setQueryData<Post>(postKeys.detail(POST_ID), post, { updatedAt: Date.now() - 61 * 1000 });
      api.getPostDetail.mockResolvedValue({ ...post, likeCount: 9 });

      const { result } = renderHook(() => usePostDetail({ enabled: true, postId: POST_ID }), {
        wrapper: createQueryClientWrapper(queryClient),
      });

      expect(result.current.post).toEqual(post);
      expect(result.current.isLoading).toBe(false);
      await waitFor(() => expect(result.current.post?.likeCount).toBe(9));
      expect(api.getPostDetail).toHaveBeenCalledTimes(1);
    });

    it('캐시에 없는 게시글이면 getPostDetail을 호출해 상세를 받아온다', async () => {
      api.getPostDetail.mockResolvedValue(post);

      const { result } = renderHook(() => usePostDetail({ enabled: true, postId: POST_ID }), { wrapper: createQueryClientWrapper() });

      await waitFor(() => expect(result.current.post).toEqual(post));
      expect(api.getPostDetail).toHaveBeenCalledWith(POST_ID);
      expect(api.getPostDetail).toHaveBeenCalledTimes(1);
    });

    it('getPostDetail 실패 시 post는 null, error에 메시지가 채워진다', async () => {
      api.getPostDetail.mockRejectedValue(new Error('network error'));

      const { result } = renderHook(() => usePostDetail({ enabled: true, postId: POST_ID }), { wrapper: createQueryClientWrapper() });

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.post).toBeNull();
      expect(result.current.error).toBe('network error');
    });

    it('이미 보여 주던 게시글이 있으면, 다시 받기가 실패해도 오류로 바꾸지 않고 그 게시글을 그대로 보여 준다', async () => {
      api.getPostDetail.mockResolvedValueOnce(post);
      const queryClient = createTestQueryClient();
      const { result } = renderHook(() => usePostDetail({ enabled: true, postId: POST_ID }), {
        wrapper: createQueryClientWrapper(queryClient),
      });
      await waitFor(() => expect(result.current.post).toEqual(post));

      api.getPostDetail.mockRejectedValueOnce(new Error('network error'));
      await act(async () => {
        await queryClient.refetchQueries({ queryKey: postKeys.detail(POST_ID) });
      });

      await waitFor(() => expect(queryClient.getQueryState(postKeys.detail(POST_ID))?.status).toBe('error'));
      expect(result.current.post).toEqual(post);
      expect(result.current.error).toBeNull();
    });

    it('한 번 받아 온 게시글을 닫았다가 60초 안에 다시 열면 캐시를 재사용해 다시 요청하지 않는다', async () => {
      api.getPostDetail.mockResolvedValue(post);
      const wrapper = createQueryClientWrapper(createTestQueryClient());

      const first = renderHook(() => usePostDetail({ enabled: true, postId: POST_ID }), { wrapper });
      await waitFor(() => expect(first.result.current.post).toEqual(post));
      first.unmount();

      const second = renderHook(() => usePostDetail({ enabled: true, postId: POST_ID }), { wrapper });

      expect(second.result.current.post).toEqual(post);
      expect(second.result.current.isLoading).toBe(false);
      expect(api.getPostDetail).toHaveBeenCalledTimes(1);
    });

    it('[캐시 미스] 다른 QueryClient(=별도 세션)에서는 캐시를 공유하지 않아 다시 요청한다', async () => {
      api.getPostDetail.mockResolvedValue(post);

      const first = renderHook(() => usePostDetail({ enabled: true, postId: POST_ID }), { wrapper: createQueryClientWrapper() });
      await waitFor(() => expect(first.result.current.post).toEqual(post));
      first.unmount();

      const second = renderHook(() => usePostDetail({ enabled: true, postId: POST_ID }), { wrapper: createQueryClientWrapper() });
      await waitFor(() => expect(second.result.current.post).toEqual(post));
      expect(api.getPostDetail).toHaveBeenCalledTimes(2);
    });
  });

  describe('usePostCacheSync — 카드가 게시글 상세 캐시를 구독만 하는 훅(#153)', () => {
    it('넘겨받은 게시글을 즉시 보여 주고 받아 오지 않는다', () => {
      const { result } = renderHook(() => usePostCacheSync(POST_ID, post), { wrapper: createQueryClientWrapper() });

      expect(result.current.post).toEqual(post);
      expect(api.getPostDetail).not.toHaveBeenCalled();
    });

    it('캐시에 이미 값이 있어도 받아 오지 않는다(enabled: false)', () => {
      const queryClient = createTestQueryClient();
      queryClient.setQueryData(postKeys.detail(POST_ID), post);

      renderHook(() => usePostCacheSync(POST_ID, post), { wrapper: createQueryClientWrapper(queryClient) });

      expect(api.getPostDetail).not.toHaveBeenCalled();
    });

    it('다른 곳에서 같은 게시글의 캐시를 고치면 그 값을 보여 준다', async () => {
      const queryClient = createTestQueryClient();
      const { result } = renderHook(() => usePostCacheSync(POST_ID, post), { wrapper: createQueryClientWrapper(queryClient) });
      expect(result.current.post.likeCount).toBe(0);

      act(() => {
        queryClient.setQueryData(postKeys.detail(POST_ID), { ...post, likeCount: 5, isLiked: true });
      });

      await waitFor(() => expect(result.current.post.likeCount).toBe(5));
      expect(result.current.post.isLiked).toBe(true);
    });
  });
});
