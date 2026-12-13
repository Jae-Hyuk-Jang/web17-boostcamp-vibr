import { renderHook, waitFor, act } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';
import type { PostResponseDto as Post } from '@repo/dto';

import usePostReactions, { getEffectivePollMs } from './usePostReactions';
import { usePostCacheSync } from '@/queries/post';
import { postKeys } from '@/queryKeys';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

// 좋아요·댓글 요청은 queries/post.ts가 보낸다. mock은 그 파일이 실제로 import하는 경로와 같아야 한다
jest.mock('@/api/internal/like', () => ({
  addLike: jest.fn(),
  removeLike: jest.fn(),
}));

jest.mock('@/api/internal/comment', () => ({
  getComments: jest.fn(),
  createComment: jest.fn(),
}));

jest.mock('@/api/internal/auth', () => ({
  authMe: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const { addLike, removeLike } = jest.requireMock('@/api/internal/like') as { addLike: jest.Mock; removeLike: jest.Mock };
const { getComments, createComment } = jest.requireMock('@/api/internal/comment') as {
  getComments: jest.Mock;
  createComment: jest.Mock;
};
const { authMe } = jest.requireMock('@/api/internal/auth') as { authMe: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

const mockPost = (overrides: Partial<Post> = {}): Post => ({
  id: 'post-1',
  author: { id: 'author-1', nickname: 'author', profileImgUrl: null },
  playlist: { id: 'playlist-test', title: '테스트 플레이리스트', coverImageUrls: [], tracksCount: 0 },
  coverImgUrl: '',
  musics: [],
  content: 'content',
  likeCount: 0,
  commentCount: 0,
  createdAt: new Date().toISOString(),
  isEdited: false,
  isLiked: false,
  ...overrides,
});

/** 상세 모달(usePostDetailModal)처럼 게시글 상세 캐시의 좋아요 상태를 그대로 넘겨 쓴다 */
const renderReactions = (queryClient: QueryClient, seed: Post = mockPost(), pollMs?: number) =>
  renderHook(
    () => {
      const { post } = usePostCacheSync(seed.id, seed);
      return usePostReactions({ enabled: true, postId: seed.id, isLiked: post.isLiked, likeCount: post.likeCount, pollMs });
    },
    { wrapper: createQueryClientWrapper(queryClient) },
  );

describe('usePostReactions — 게시글 반응 상태 특성화 테스트 (상세 모달 측)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getComments.mockResolvedValue({ comments: [] });
    authMe.mockResolvedValue({ id: 'me', nickname: 'me', profileImgUrl: null });
  });

  it('[카드 ↔ 모달 동기화] 좋아요를 누르면 postKeys.detail 캐시에 반영되고, 모달은 그 캐시 값을 보여 준다(카드와 같은 키)', async () => {
    addLike.mockResolvedValue({ postId: 'post-1', isLiked: true, likeCount: 4 });
    const queryClient = createTestQueryClient();
    const { result } = renderReactions(queryClient, mockPost({ isLiked: false, likeCount: 3 }));
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    act(() => {
      result.current.toggleLike();
    });

    await waitFor(() => expect(result.current.isLiked).toBe(true));
    expect(result.current.likeCount).toBe(4);
    expect(addLike).toHaveBeenCalledWith({ postId: 'post-1' });
    // PostCard.tsx(usePostCacheSync)가 읽는 것과 정확히 같은 캐시 키
    expect(queryClient.getQueryData(postKeys.detail('post-1'))).toMatchObject({ isLiked: true, likeCount: 4 });
  });

  it('좋아요가 실패하면 캐시가 되돌아가고 한 번 알린다', async () => {
    removeLike.mockRejectedValue(new Error('network error'));
    const queryClient = createTestQueryClient();
    const { result } = renderReactions(queryClient, mockPost({ isLiked: true, likeCount: 5 }));
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    act(() => {
      result.current.toggleLike();
    });

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('좋아요를 반영하지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(result.current.isLiked).toBe(true));
    expect(result.current.likeCount).toBe(5);
    expect(queryClient.getQueryData(postKeys.detail('post-1'))).toMatchObject({ isLiked: true, likeCount: 5 });
  });

  it('[재현·버그 후보] authMe() 응답이 오기 전에 좋아요를 누르면, 실제로는 로그인 사용자여도 조용히 아무 일도 일어나지 않는다', async () => {
    addLike.mockResolvedValue({ postId: 'post-1', isLiked: true, likeCount: 4 });
    let resolveAuthMe!: (value: { id: string; nickname: string; profileImgUrl: string | null }) => void;
    authMe.mockReturnValue(
      new Promise((resolve) => {
        resolveAuthMe = resolve;
      }),
    );

    const { result } = renderReactions(createTestQueryClient(), mockPost({ isLiked: false, likeCount: 3 }));

    // authMe()가 아직 resolve되지 않은 시점 — isAuthenticated는 초기값 false를 유지 중
    expect(result.current.isAuthenticated).toBe(false);

    await act(async () => {
      result.current.toggleLike();
    });

    // 모달의 좋아요 버튼은 이 동안 꺼져 있다(PostDetailActions). 훅도 자체 authMe() 판정에 따라 토글을 무시한다
    expect(addLike).not.toHaveBeenCalled();
    expect(result.current.isLiked).toBe(false);

    await act(async () => {
      resolveAuthMe({ id: 'me', nickname: 'me', profileImgUrl: null });
    });
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));
  });

  it('[카드 ↔ 모달 동기화] 댓글 작성 성공 시(서버가 read-after-write를 보장하는 경우) postKeys.detail 캐시의 commentCount를 갱신한다', async () => {
    createComment.mockResolvedValue({ id: 'server-comment-1' });
    const queryClient = createTestQueryClient();
    const { result } = renderReactions(queryClient, mockPost({ commentCount: 0 }));
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    act(() => {
      result.current.setCommentText('안녕하세요');
    });

    // 이후 폴링(getComments)이 방금 생성된 댓글을 반영한다고 가정(서버가 read-after-write를 보장하는 "정상" 케이스).
    // 이 가정이 항상 성립하지는 않는다는 것을 아래 [버그 #39] 테스트에서 별도로 검증한다.
    getComments.mockResolvedValue({
      comments: [
        {
          id: 'server-comment-1',
          content: '안녕하세요',
          createdAt: new Date().toISOString(),
          author: { id: 'me', nickname: 'me', profileImgUrl: null },
        },
      ],
    });

    await act(async () => {
      await result.current.submitComment();
    });

    await waitFor(() => expect(queryClient.getQueryData(postKeys.detail('post-1'))).toMatchObject({ commentCount: 1 }));
    expect(result.current.commentCount).toBe(1);
  });

  it('[수정 완료·버그 #39] 댓글 작성 직후 폴링(getComments)의 서버 응답이 아직 새 댓글을 포함하지 않아도, 방금 작성한 댓글이 사라지지 않는다', async () => {
    // createComment는 성공하지만(실제로는 서버에 저장됨), getComments는 계속 빈 목록만 반환한다고 가정
    // — 캐시 지연/읽기 replica lag/네트워크 순서 역전 등으로 실무에서 충분히 발생할 수 있는 타이밍이다.
    // mutation 성공 직후 다시 받지 않고 임시 id를 서버 id로 바꾼 결과를 그대로 믿으므로, 이 응답이
    // 새 댓글을 아직 반영하지 않았어도 화면에서 사라지지 않는다.
    createComment.mockResolvedValue({ id: 'server-comment-1' });
    getComments.mockResolvedValue({ comments: [] });
    const queryClient = createTestQueryClient();
    const { result } = renderReactions(queryClient, mockPost({ commentCount: 0 }));
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    act(() => {
      result.current.setCommentText('방금 쓴 댓글');
    });
    await act(async () => {
      await result.current.submitComment();
    });

    await waitFor(() => expect(result.current.comments).toHaveLength(1));
    expect(result.current.comments[0]).toMatchObject({ id: 'server-comment-1', content: '방금 쓴 댓글' });
    expect(result.current.commentCount).toBe(1);
    expect(queryClient.getQueryData(postKeys.detail('post-1'))).toMatchObject({ commentCount: 1 });
  });

  it('댓글 작성 실패 시 낙관적으로 추가했던 임시 댓글이 제거되고 캐시의 댓글 수도 되돌아가며, 한 번 알린다', async () => {
    createComment.mockRejectedValue(new Error('network error'));
    const queryClient = createTestQueryClient();
    const { result } = renderReactions(queryClient, mockPost({ commentCount: 0 }));
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    act(() => {
      result.current.setCommentText('실패할 댓글');
    });
    await act(async () => {
      await result.current.submitComment();
    });

    await waitFor(() => expect(result.current.comments).toHaveLength(0));
    expect(queryClient.getQueryData(postKeys.detail('post-1'))).toMatchObject({ commentCount: 0 });
    // 실패 알림은 공용 오류 처리(queryClient.ts)가 useCreateComment의 meta.errorMessage로 띄운다
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('댓글을 등록하지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  it('상세 모달을 열고 댓글 목록을 받기 전에는, 게시글 상세의 댓글 수를 0으로 덮지 않는다', async () => {
    // 예전에는 목록을 받기 전의 빈 배열 길이(0)를 댓글 수로 써서, 카드의 숫자가 0으로 깜박이고
    // 목록 조회가 실패하면 0으로 남았다
    let resolveComments!: (value: { comments: unknown[] }) => void;
    getComments.mockReturnValue(
      new Promise((resolve) => {
        resolveComments = resolve;
      }),
    );
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(postKeys.detail('post-1'), mockPost({ commentCount: 7 }));

    renderReactions(queryClient, mockPost({ commentCount: 7 }));
    await waitFor(() => expect(getComments).toHaveBeenCalledTimes(1));

    expect(queryClient.getQueryData(postKeys.detail('post-1'))).toMatchObject({ commentCount: 7 });

    const author = { id: 'u', nickname: 'u', profileImgUrl: null };
    await act(async () => {
      resolveComments({
        comments: [
          { id: 'c1', content: '1', createdAt: '2026-01-01T00:00:00.000Z', author },
          { id: 'c2', content: '2', createdAt: '2026-01-01T00:00:00.000Z', author },
        ],
      });
    });

    await waitFor(() => expect(queryClient.getQueryData(postKeys.detail('post-1'))).toMatchObject({ commentCount: 2 }));
  });

  it('[회귀 안전망 #44] 좋아요 요청이 진행 중일 때 다시 toggleLike를 호출해도(같은 틱 포함) API가 한 번만 호출된다', async () => {
    let resolveAddLike!: (value: unknown) => void;
    addLike.mockReturnValue(
      new Promise((resolve) => {
        resolveAddLike = resolve;
      }),
    );

    const { result } = renderReactions(createTestQueryClient(), mockPost({ isLiked: false, likeCount: 3 }));
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    act(() => {
      result.current.toggleLike(); // 첫 호출 — 아직 응답 안 옴
      result.current.toggleLike(); // 같은 틱에 재호출
    });
    await waitFor(() => expect(result.current.isSubmittingLike).toBe(true));
    act(() => {
      result.current.toggleLike(); // 진행 중에 재호출
    });

    await waitFor(() => expect(addLike).toHaveBeenCalledTimes(1));
    expect(removeLike).not.toHaveBeenCalled();

    await act(async () => {
      resolveAddLike({ postId: 'post-1', isLiked: true, likeCount: 4 });
    });
    await waitFor(() => expect(result.current.isSubmittingLike).toBe(false));
    expect(result.current.isLiked).toBe(true);
  });

  it('[회귀 안전망 #44] usePostReactions의 반환 객체는 고정된 13개 필드를 그대로 유지한다 (상세 모달 UI가 읽는 계약)', async () => {
    const { result } = renderReactions(createTestQueryClient());
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    const expectedKeys = [
      'isAuthenticated',
      'isLiked',
      'likeCount',
      'toggleLike',
      'isSubmittingLike',
      'comments',
      'isCommentsLoading',
      'commentText',
      'setCommentText',
      'submitComment',
      'isSubmittingComment',
      'commentCount',
      'refetchComments',
    ].sort();

    expect(Object.keys(result.current).sort()).toEqual(expectedKeys);
    expect(typeof result.current.toggleLike).toBe('function');
    expect(typeof result.current.submitComment).toBe('function');
    expect(typeof result.current.setCommentText).toBe('function');
    expect(typeof result.current.refetchComments).toBe('function');
    expect(typeof result.current.isLiked).toBe('boolean');
    expect(typeof result.current.likeCount).toBe('number');
    expect(typeof result.current.isSubmittingLike).toBe('boolean');
  });

  it('[Behavior Invariant] getEffectivePollMs — 탭이 숨겨지면 폴링 주기가 6배(최소 30초)로 늘어난다', () => {
    const originalVisibilityState = document.visibilityState;
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    expect(getEffectivePollMs(5000)).toBe(5000);

    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    expect(getEffectivePollMs(5000)).toBe(30000); // 5000*6=30000, 최소 30초 바닥과 동일
    expect(getEffectivePollMs(1000)).toBe(30000); // 1000*6=6000 < 30000 바닥 → 바닥값 적용

    Object.defineProperty(document, 'visibilityState', { value: originalVisibilityState, configurable: true });
  });

  it('[Behavior Invariant] 입력 중이면 폴링 주기가 지나도 댓글을 다시 조회하지 않는다', async () => {
    getComments.mockResolvedValue({ comments: [] });

    const { result } = renderReactions(createTestQueryClient(), mockPost(), 1000);
    await waitFor(() => expect(getComments).toHaveBeenCalledTimes(1));

    act(() => {
      result.current.setCommentText('입력 중');
    });

    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(getComments).toHaveBeenCalledTimes(1);
  });

  it('[Behavior Invariant] 댓글 전송 중이면 폴링 주기가 지나도 댓글을 다시 조회하지 않는다', async () => {
    getComments.mockResolvedValue({ comments: [] });
    let resolveCreateComment!: (value: { id: string }) => void;
    createComment.mockReturnValue(
      new Promise((resolve) => {
        resolveCreateComment = resolve;
      }),
    );

    const { result } = renderReactions(createTestQueryClient(), mockPost(), 1000);
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));
    await waitFor(() => expect(getComments).toHaveBeenCalledTimes(1));

    act(() => {
      result.current.setCommentText('전송 중인 댓글');
    });
    let submitPromise!: Promise<void>;
    act(() => {
      submitPromise = result.current.submitComment();
    });
    await waitFor(() => expect(result.current.isSubmittingComment).toBe(true));

    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(getComments).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveCreateComment({ id: 'server-comment-1' });
      await submitPromise;
    });
  });
});
