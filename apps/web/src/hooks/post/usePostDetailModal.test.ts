import { renderHook, act, waitFor } from '@testing-library/react';
import type { MusicResponseDto, PostResponseDto as Post } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';

import type { QueryClient } from '@tanstack/react-query';

import { usePostDetailModal } from './usePostDetailModal';
import { useModalStore, MODAL_TYPES } from '@/stores/useModalStore';
import { usePlayerStore } from '@/stores/usePlayerStore';
import { postKeys } from '@/queryKeys';
import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => '/',
}));

jest.mock('react-toastify', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('@/api/internal/post', () => ({
  updatePost: jest.fn(),
}));

jest.mock('@/hooks/useIsMobile', () => ({
  __esModule: true,
  default: () => false,
}));

// usePostDetail만 가짜로 두고, 같은 파일의 쓰기 훅(useUpdatePostContent)은 실제 구현을 쓴다(API만 위에서 mock)
jest.mock('@/queries/post', () => ({
  ...jest.requireActual('@/queries/post'),
  usePostDetail: jest.fn(),
}));

jest.mock('@/hooks', () => {
  const actual = jest.requireActual('@/hooks');
  return {
    ...actual,
    useLikedUsers: jest.fn(),
    usePostReactions: jest.fn(),
    usePostDetailUxLog: jest.fn(),
  };
});

const { usePostDetail } = jest.requireMock('@/queries/post') as { usePostDetail: jest.Mock };
const { useLikedUsers, usePostReactions, usePostDetailUxLog } = jest.requireMock('@/hooks') as {
  useLikedUsers: jest.Mock;
  usePostReactions: jest.Mock;
  usePostDetailUxLog: jest.Mock;
};
const mockRecordPlayedMusic = jest.fn();
const initialPlayerState = usePlayerStore.getState();

const music = (id: string): MusicResponseDto => ({
  id,
  title: `곡 ${id}`,
  artistName: '가수',
  albumCoverUrl: 'cover',
  trackUri: `uri-${id}`,
  provider: MusicProvider.ITUNES,
  durationMs: 1000,
});
const { updatePost } = jest.requireMock('@/api/internal/post') as { updatePost: jest.Mock };

const mockPost = (overrides: Partial<Post> = {}): Post => ({
  id: 'post-1',
  author: { id: 'author-1', nickname: 'author', profileImgUrl: null },
  playlist: { id: 'playlist-test', title: '테스트 플레이리스트', coverImageUrls: [], tracksCount: 0 },
  coverImgUrl: '',
  musics: [],
  content: 'content',
  likeCount: 3,
  commentCount: 0,
  createdAt: new Date().toISOString(),
  isEdited: false,
  isLiked: true,
  ...overrides,
});

const openModalFor = (post: Post, extraProps: Record<string, unknown> = {}) => {
  useModalStore.getState().openModal(MODAL_TYPES.POST_DETAIL, { postId: post.id, ...extraProps });
};

describe('usePostDetailModal', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
    queryClient = createTestQueryClient();
    seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true });

    usePostDetail.mockReturnValue({ post: mockPost(), isLoading: false, error: null });
    useLikedUsers.mockReturnValue({ users: [], isLoading: false, errorMsg: null, refetch: jest.fn() });
    usePostReactions.mockReturnValue({
      isAuthenticated: true,
      isLiked: false,
      likeCount: 0,
      toggleLike: jest.fn(),
      isSubmittingLike: false,
      comments: [],
      isCommentsLoading: false,
      commentText: '',
      setCommentText: jest.fn(),
      submitComment: jest.fn(),
      isSubmittingComment: false,
      commentCount: 0,
      refetchComments: jest.fn(),
    });
    usePostDetailUxLog.mockReturnValue({ recordPlayedMusic: mockRecordPlayedMusic, emit: jest.fn() });
    mockRecordPlayedMusic.mockClear();
    updatePost.mockReset();
    mockPush.mockClear();
  });

  afterEach(() => {
    usePlayerStore.setState(initialPlayerState, true);
  });

  it('전체 재생은 플레이어의 playAll로 곡 전체를 재생하고, 모달 사용 기록에 첫 곡을 남긴다', () => {
    const playAll = jest.fn();
    usePlayerStore.setState({ playAll });
    const post = mockPost({ musics: [music('a'), music('b')] });
    usePostDetail.mockReturnValue({ post, isLoading: false, error: null });
    openModalFor(post);

    const { result } = renderHook(() => usePostDetailModal(), { wrapper: createQueryClientWrapper(queryClient) });
    act(() => {
      result.current.player.handlePlayAll();
    });

    expect(playAll).toHaveBeenCalledWith(post.musics);
    expect(mockRecordPlayedMusic).toHaveBeenCalledWith('a');
  });

  it('곡이 없으면 전체 재생과 사용 기록을 하지 않는다', () => {
    const playAll = jest.fn();
    usePlayerStore.setState({ playAll });
    const post = mockPost({ musics: [] });
    usePostDetail.mockReturnValue({ post, isLoading: false, error: null });
    openModalFor(post);

    const { result } = renderHook(() => usePostDetailModal(), { wrapper: createQueryClientWrapper(queryClient) });
    act(() => {
      result.current.player.handlePlayAll();
    });

    expect(playAll).not.toHaveBeenCalled();
    expect(mockRecordPlayedMusic).not.toHaveBeenCalled();
  });

  it('usePostReactions에 post(캐시 반영값) > passedPost 순으로 우선한 좋아요 상태를 넘긴다', () => {
    // post는 usePostDetail(postKeys.detail 캐시)에서 온 값이라, 다른 소비처(PostCard 등)가
    // 좋아요를 바꾸면 캐시가 갱신되고 usePostDetail의 post도 그 값을 그대로 반영한다.
    const post = mockPost({ isLiked: false, likeCount: 1 });
    usePostDetail.mockReturnValue({ post, isLoading: false, error: null });
    openModalFor(post);

    renderHook(() => usePostDetailModal(), { wrapper: createQueryClientWrapper(queryClient) });

    expect(usePostReactions).toHaveBeenCalledWith(expect.objectContaining({ enabled: true, postId: 'post-1', isLiked: false, likeCount: 1 }));
  });

  it('좋아요한 사용자 목록을 열면 useLikedUsers가 enabled: true로 재호출된다', () => {
    const post = mockPost();
    usePostDetail.mockReturnValue({ post, isLoading: false, error: null });
    openModalFor(post);

    const { result, rerender } = renderHook(() => usePostDetailModal(), { wrapper: createQueryClientWrapper(queryClient) });

    expect(useLikedUsers).toHaveBeenLastCalledWith(expect.objectContaining({ enabled: false, postId: 'post-1' }));

    act(() => {
      result.current.likedUsers.open();
    });
    rerender();

    expect(useLikedUsers).toHaveBeenLastCalledWith(expect.objectContaining({ enabled: true, postId: 'post-1' }));
  });

  it('modalProps.initialIsEditing이 true면 editing이 초기 렌더부터 편집 모드로 시작한다', () => {
    const post = mockPost({ content: 'original' });
    usePostDetail.mockReturnValue({ post, isLoading: false, error: null });
    openModalFor(post, { initialIsEditing: true, initialEditingContent: 'draft from feed' });

    const { result } = renderHook(() => usePostDetailModal(), { wrapper: createQueryClientWrapper(queryClient) });

    expect(result.current.editing.isEditing).toBe(true);
    expect(result.current.editing.draft).toBe('draft from feed');
  });

  it('editing.commit 성공 시 updatePost를 호출하고 게시글 상세 캐시의 본문을 고친다', async () => {
    const post = mockPost({ content: 'original' });
    usePostDetail.mockReturnValue({ post, isLoading: false, error: null });
    queryClient.setQueryData(postKeys.detail(post.id), post);
    updatePost.mockResolvedValue(undefined);
    openModalFor(post);

    const { result } = renderHook(() => usePostDetailModal(), { wrapper: createQueryClientWrapper(queryClient) });

    act(() => {
      result.current.editing.startEdit('original');
    });
    act(() => {
      result.current.editing.setDraft('updated');
    });
    await act(async () => {
      await result.current.editing.commit();
    });

    expect(updatePost).toHaveBeenCalledWith('post-1', { content: 'updated' });
    expect(queryClient.getQueryData<Post>(postKeys.detail(post.id))?.content).toBe('updated');
  });

  it('handleClose는 모달을 닫는다', () => {
    const post = mockPost();
    usePostDetail.mockReturnValue({ post, isLoading: false, error: null });
    openModalFor(post);

    const { result } = renderHook(() => usePostDetailModal(), { wrapper: createQueryClientWrapper(queryClient) });

    act(() => {
      result.current.handleClose();
    });

    expect(useModalStore.getState().isOpen).toBe(false);
  });

  it('handleUserClick은 해당 사용자 프로필로 이동한다', () => {
    const post = mockPost();
    usePostDetail.mockReturnValue({ post, isLoading: false, error: null });
    openModalFor(post);

    const { result } = renderHook(() => usePostDetailModal(), { wrapper: createQueryClientWrapper(queryClient) });

    act(() => {
      result.current.handleUserClick('other-user');
    });

    expect(mockPush).toHaveBeenCalledWith('/profile/other-user');
  });

  it('postId가 없으면 모달을 자동으로 닫는다', async () => {
    useModalStore.getState().openModal(MODAL_TYPES.POST_DETAIL, {});

    renderHook(() => usePostDetailModal(), { wrapper: createQueryClientWrapper(queryClient) });

    await waitFor(() => {
      expect(useModalStore.getState().isOpen).toBe(false);
    });
  });
});
