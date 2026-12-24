import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import type { PostResponseDto as Post } from '@repo/dto';

import PostCard from './PostCard';
import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { postKeys } from '@/services/cache/queryKeys';
import { MODAL_TYPES, useModalStore } from '@/stores';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

jest.mock('./PostHeader', () => ({
  __esModule: true,
  default: ({ onEditPost }: { onEditPost?: () => void }) => (
    <div data-testid="post-header">
      {onEditPost && (
        <button type="button" onClick={onEditPost}>
          수정하기
        </button>
      )}
    </div>
  ),
}));
jest.mock('./PostMedia', () => ({ __esModule: true, default: () => <div data-testid="post-media" /> }));
jest.mock('./PostActions', () => ({
  __esModule: true,
  default: ({
    post,
    onClickLike,
    onClickLikeCount,
    disabledLike,
  }: {
    post: Post;
    onClickLike: () => void;
    onClickLikeCount: () => void;
    disabledLike: boolean;
  }) => (
    <>
      <button data-testid="like-button" onClick={onClickLike} disabled={disabledLike}>
        like:{String(post.isLiked)}:{post.likeCount}:comments:{post.commentCount}
      </button>
      <button type="button" onClick={onClickLikeCount}>
        좋아요 수
      </button>
    </>
  ),
}));

// 좋아요 요청은 services/cache/post.ts의 useTogglePostLike가 보낸다. mock은 그 파일이 실제로 import하는 경로와 같아야 한다
jest.mock('@/services/api/internal/like', () => ({
  addLike: jest.fn(),
  removeLike: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const { addLike, removeLike } = jest.requireMock('@/services/api/internal/like') as { addLike: jest.Mock; removeLike: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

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
  isLiked: false,
  ...overrides,
});

const renderPostCard = (
  post: Post,
  queryClient = createTestQueryClient(),
  loggedIn: { userId: string | null; isAuthenticated: boolean } = { userId: 'me', isAuthenticated: true },
) => {
  seedAuthMe(queryClient, loggedIn);
  return render(<PostCard post={post} onPlay={jest.fn()} onUserClick={jest.fn()} onOpenDetail={jest.fn()} />, {
    wrapper: createQueryClientWrapper(queryClient),
  });
};

describe('PostCard — 게시글 반응 상태 특성화 테스트', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('로그인 사용자가 좋아요를 누르면 응답 전에 반영되고, 그 값은 postKeys.detail 캐시에 있다', async () => {
    // 서버 응답 전에 반영되는지 보려고 응답을 붙잡아 둔다
    addLike.mockReturnValue(new Promise(() => undefined));
    const queryClient = createTestQueryClient();

    renderPostCard(mockPost({ isLiked: false, likeCount: 3 }), queryClient);

    const button = screen.getByTestId('like-button');
    expect(button).toHaveTextContent('like:false:3');

    fireEvent.click(button);

    await waitFor(() => expect(button).toHaveTextContent('like:true:4'));
    expect(addLike).toHaveBeenCalledWith({ postId: 'post-1' });
    // 카드가 따로 들고 있는 값이 아니라 캐시의 값이다(상세 모달도 같은 값을 본다)
    expect(queryClient.getQueryData(postKeys.detail('post-1'))).toMatchObject({ isLiked: true, likeCount: 4 });
  });

  it('좋아요 요청이 실패하면 이전 값으로 되돌리고 한 번 알린다', async () => {
    removeLike.mockRejectedValue(new Error('network error'));
    const queryClient = createTestQueryClient();

    renderPostCard(mockPost({ isLiked: true, likeCount: 5 }), queryClient);

    fireEvent.click(screen.getByTestId('like-button'));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('좋아요를 반영하지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(removeLike).toHaveBeenCalledWith('post-1');
    await waitFor(() => expect(screen.getByTestId('like-button')).toHaveTextContent('like:true:5'));
    expect(queryClient.getQueryData(postKeys.detail('post-1'))).toMatchObject({ isLiked: true, likeCount: 5 });
  });

  it('내 글의 수정하기는 게시글 id와 편집 표시만 넘겨 상세 모달을 연다(본문은 모달이 캐시에서 읽는다)', () => {
    useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
    renderPostCard(mockPost({ author: { id: 'me', nickname: 'me', profileImgUrl: null } }));

    fireEvent.click(screen.getByRole('button', { name: '수정하기' }));

    expect(useModalStore.getState().modalType).toBe(MODAL_TYPES.POST_DETAIL);
    expect(useModalStore.getState().modalProps).toEqual({ postId: 'post-1', initialIsEditing: true });
  });

  it('좋아요 수를 누르면 게시글 id만 넘겨 좋아요한 사람 목록 모달을 연다', () => {
    useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
    renderPostCard(mockPost());

    fireEvent.click(screen.getByRole('button', { name: '좋아요 수' }));

    expect(useModalStore.getState().modalType).toBe(MODAL_TYPES.LIKED_USERS);
    expect(useModalStore.getState().modalProps).toEqual({ postId: 'post-1' });
    expect(addLike).not.toHaveBeenCalled();
  });

  it('남의 글에는 수정하기가 없다', () => {
    renderPostCard(mockPost());

    expect(screen.queryByRole('button', { name: '수정하기' })).not.toBeInTheDocument();
  });

  it('비로그인 사용자는 좋아요 버튼이 비활성화되고, 클릭해도 API가 호출되지 않는다', () => {
    renderPostCard(mockPost({ isLiked: false, likeCount: 3 }), createTestQueryClient(), { userId: null, isAuthenticated: false });

    const button = screen.getByTestId('like-button');
    expect(button).toBeDisabled();

    fireEvent.click(button);
    expect(addLike).not.toHaveBeenCalled();
    expect(button).toHaveTextContent('like:false:3');
  });

  it('[카드 ↔ 모달 동기화] 다른 화면(상세 모달)이 먼저 좋아요를 캐시에 남겨두면, 카드는 마운트 즉시 그 값을 반영한다', () => {
    // 상세 모달에서 이미 좋아요를 눌러 캐시가 바뀐 상태로 카드가 나타나는 경우
    const queryClient = createTestQueryClient();
    const post = mockPost({ isLiked: false, likeCount: 3 });
    queryClient.setQueryData(postKeys.detail('post-1'), { ...post, isLiked: true, likeCount: 4 });

    // 카드가 props로 받은 건 캐시 반영 전의 "구" 서버 값 — usePostCacheSync가 캐시를 우선한다
    renderPostCard(post, queryClient);

    expect(screen.getByTestId('like-button')).toHaveTextContent('like:true:4');
  });

  it('[댓글 수 동기화] 상세 모달에서의 댓글 작성으로 캐시에 남은 commentCount를 카드가 반영한다', () => {
    const queryClient = createTestQueryClient();
    const post = mockPost({ commentCount: 2 });
    queryClient.setQueryData(postKeys.detail('post-1'), { ...post, commentCount: 7 });

    renderPostCard(post, queryClient);

    expect(screen.getByTestId('like-button')).toHaveTextContent('comments:7');
  });

  it('좋아요 요청이 진행 중이면 버튼이 꺼지고, 같은 틱에 다시 눌러도 요청을 한 번만 보낸다', async () => {
    // 예전에는 같은 틱의 두 번째 클릭이 반대로 토글돼 좋아요·취소 요청이 둘 다 나갔다(#44 특성화).
    // 이제 같은 게시글의 좋아요 요청이 진행 중이면 무시한다. 서버는 겹친 요청을 409·404로 거절하기 때문이다
    let resolveAddLike!: (value: unknown) => void;
    addLike.mockReturnValue(
      new Promise((resolve) => {
        resolveAddLike = resolve;
      }),
    );

    renderPostCard(mockPost({ isLiked: false, likeCount: 3 }));

    const button = screen.getByTestId('like-button');
    fireEvent.click(button); // 1번째 클릭 — 좋아요 ON
    fireEvent.click(button); // 같은 틱 안에서 곧바로 2번째 클릭

    await waitFor(() => expect(button).toHaveTextContent('like:true:4'));
    expect(addLike).toHaveBeenCalledTimes(1);
    expect(removeLike).not.toHaveBeenCalled();
    expect(button).toBeDisabled();

    await act(async () => {
      resolveAddLike({ postId: 'post-1', isLiked: true, likeCount: 4 });
    });
    await waitFor(() => expect(button).not.toBeDisabled());
    expect(button).toHaveTextContent('like:true:4');
  });
});
