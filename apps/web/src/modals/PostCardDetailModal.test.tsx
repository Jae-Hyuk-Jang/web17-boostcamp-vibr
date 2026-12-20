import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { MusicResponseDto as Music, PostResponseDto as Post } from '@repo/dto';

import PostCardDetailModal from './PostCardDetailModal';
import { MODAL_TYPES, useModalStore } from '@/stores/useModalStore';
import { usePlayerStore } from '@/stores/usePlayerStore';
import { postKeys } from '@/services/cache/queryKeys';
import { seedAuthMe } from '@/test-utils/authMeTestUtils';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import { clickBackdrop } from '@/test-utils/layerTestUtils';

// 모달을 여는 쪽(모달 스토어)과 서버 요청만 가짜로 두고, 모달 안의 컴포넌트와 훅은 모두 실제 구현을 쓴다.
// 그래서 이 파일은 모달 안을 어떻게 나눴는지와 관계없이 사용자가 보는 동작을 확인한다.

const mockPush = jest.fn();
const mockUsePathname = jest.fn(() => '/');
const mockUseIsMobile = jest.fn(() => false);

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => mockUsePathname(),
}));

jest.mock('@/hooks/useIsMobile', () => ({
  __esModule: true,
  default: () => mockUseIsMobile(),
}));

jest.mock('react-toastify', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('@/services/api/internal/log', () => ({
  ...jest.requireActual('@/services/api/internal/log'),
  enqueueLog: jest.fn(),
}));

jest.mock('@/services/api/internal/auth', () => ({ authMe: jest.fn() }));
jest.mock('@/services/api/internal/post', () => ({ getPostDetail: jest.fn(), updatePost: jest.fn(), deletePost: jest.fn(), createPost: jest.fn() }));
jest.mock('@/services/api/internal/comment', () => ({ getComments: jest.fn(), createComment: jest.fn() }));
jest.mock('@/services/api/internal/like', () => ({ addLike: jest.fn(), removeLike: jest.fn(), getLikedUsers: jest.fn() }));

const { enqueueLog } = jest.requireMock('@/services/api/internal/log') as { enqueueLog: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { success: jest.Mock; error: jest.Mock } };
const { authMe } = jest.requireMock('@/services/api/internal/auth') as { authMe: jest.Mock };
const { updatePost, getPostDetail } = jest.requireMock('@/services/api/internal/post') as { updatePost: jest.Mock; getPostDetail: jest.Mock };
const { getComments, createComment } = jest.requireMock('@/services/api/internal/comment') as { getComments: jest.Mock; createComment: jest.Mock };
const { addLike, getLikedUsers } = jest.requireMock('@/services/api/internal/like') as { addLike: jest.Mock; getLikedUsers: jest.Mock };

const music = (id: string): Music => ({
  id,
  trackUri: `uri-${id}`,
  provider: 'YOUTUBE' as Music['provider'],
  albumCoverUrl: 'https://example.com/cover.jpg',
  title: `title-${id}`,
  artistName: 'Artist',
  durationMs: 180000,
});

const makePost = (overrides: Partial<Post> = {}): Post => ({
  id: 'post-1',
  author: { id: 'author-1', nickname: 'author', profileImgUrl: null },
  playlist: { id: 'playlist-1', title: '플레이리스트', coverImageUrls: [], tracksCount: 2 },
  coverImgUrl: '',
  musics: [music('music-1'), music('music-2')],
  content: 'original',
  likeCount: 3,
  commentCount: 0,
  createdAt: new Date().toISOString(),
  isEdited: false,
  isLiked: false,
  ...overrides,
});

const comment = (id: string, content: string) => ({
  id,
  content,
  createdAt: new Date().toISOString(),
  author: { id: 'someone', nickname: 'someone', profileImgUrl: null },
});

type Viewer = 'me' | 'author' | 'guest';

const setup = ({
  post = makePost(),
  viewer = 'me' as Viewer,
  initialIsEditing,
}: { post?: Post; viewer?: Viewer; initialIsEditing?: boolean } = {}) => {
  const queryClient = createTestQueryClient();
  // 카드가 게시글 상세 캐시를 채워 둔 상태에서 여는 경로(보통의 경로)
  queryClient.setQueryData(postKeys.detail(post.id), post);
  if (viewer === 'guest') {
    // 로그인하지 않았으면 /user/me가 401로 실패한다
    authMe.mockRejectedValue(new Error('401'));
  } else {
    seedAuthMe(queryClient, { userId: viewer === 'author' ? 'author-1' : 'me', isAuthenticated: true });
  }
  useModalStore.getState().openModal(MODAL_TYPES.POST_DETAIL, { postId: post.id, initialIsEditing });
  const view = render(<PostCardDetailModal />, { wrapper: createQueryClientWrapper(queryClient) });
  return { ...view, queryClient };
};

const loggedEvents = () => enqueueLog.mock.calls.map(([event]) => event);
// 안내 문구는 화면 폭마다 달라서 이름으로 찾는다
const commentInput = () => screen.getByRole('textbox', { name: '댓글' }) as HTMLTextAreaElement;

beforeEach(() => {
  jest.clearAllMocks();
  useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
  usePlayerStore.setState({ currentMusic: null, isPlaying: false, queue: [] });
  mockUsePathname.mockReturnValue('/');
  mockUseIsMobile.mockReturnValue(false);
  getComments.mockResolvedValue([]);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('게시글 상세 모달 — 받는 동안', () => {
  it('게시글을 받는 동안에는 머리와 본문을 그리지 않는다(빈 글의 작성일이 1970년으로 나오지 않는다)', () => {
    const queryClient = createTestQueryClient();
    getPostDetail.mockReturnValueOnce(new Promise(() => {}));
    seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true });
    useModalStore.getState().openModal(MODAL_TYPES.POST_DETAIL, { postId: 'post-1' });

    render(<PostCardDetailModal />, { wrapper: createQueryClientWrapper(queryClient) });

    const dialog = screen.getByRole('dialog');
    expect(dialog).not.toHaveTextContent(/일 전|방금 전/);
    expect(screen.queryByRole('button', { name: /전체 재생/ })).not.toBeInTheDocument();
  });
});

describe('게시글 상세 모달 — 받지 못했을 때', () => {
  it('게시글을 받지 못하면 서버 문구 대신 한국어 문구와 다시 시도를 보여 주고, 누르면 다시 받는다', async () => {
    const queryClient = createTestQueryClient();
    getPostDetail.mockRejectedValueOnce(new Error('Request failed with status code 500')).mockResolvedValueOnce(makePost());
    seedAuthMe(queryClient, { userId: 'me', isAuthenticated: true });
    useModalStore.getState().openModal(MODAL_TYPES.POST_DETAIL, { postId: 'post-1' });

    render(<PostCardDetailModal />, { wrapper: createQueryClientWrapper(queryClient) });

    expect(await screen.findByText('게시글을 불러오지 못했습니다.')).toBeInTheDocument();
    expect(screen.queryByText(/Request failed/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /다시 시도/ }));

    await waitFor(() => expect(screen.queryByText('게시글을 불러오지 못했습니다.')).not.toBeInTheDocument());
    expect(getPostDetail).toHaveBeenCalledTimes(2);
  });
});

describe('게시글 상세 모달 — 사용 기록', () => {
  it('데스크톱 배경을 눌러 닫으면 사용 기록을 한 번 보낸다', () => {
    const { unmount } = setup();

    clickBackdrop('게시글 상세');
    unmount();

    expect(useModalStore.getState().isOpen).toBe(false);
    expect(loggedEvents()).toHaveLength(1);
    expect(loggedEvents()[0]).toMatchObject({ targetPostId: 'post-1', meta: { playedMusicCount: 0 } });
  });

  it('모바일 시트의 배경을 눌러 닫아도 한 번 보낸다(#66)', () => {
    mockUseIsMobile.mockReturnValue(true);
    const { unmount } = setup();

    clickBackdrop('댓글');
    unmount();

    expect(useModalStore.getState().isOpen).toBe(false);
    expect(loggedEvents()).toHaveLength(1);
  });

  it('닫기 없이 화면에서 사라져도 한 번 보낸다', () => {
    const { unmount } = setup();

    unmount();

    expect(loggedEvents()).toHaveLength(1);
  });

  it('로그인하지 않았으면 보내지 않는다', async () => {
    const { unmount } = setup({ viewer: 'guest' });
    await waitFor(() => expect(authMe).toHaveBeenCalled());

    unmount();

    expect(enqueueLog).not.toHaveBeenCalled();
  });

  it('모달에서 곡을 재생하면 플레이어가 그 곡을 재생하고, 재생한 곡 수에 들어간다', () => {
    const { unmount } = setup();

    fireEvent.click(screen.getByTitle('다음'));
    fireEvent.click(screen.getByTitle('재생'));
    unmount();

    expect(usePlayerStore.getState()).toMatchObject({ currentMusic: { id: 'music-1' }, isPlaying: true });
    expect(loggedEvents()[0]).toMatchObject({ meta: { playedMusicCount: 1 } });
  });

  it('전체 재생은 곡 전체를 큐에 넣고 첫 곡을 재생하며, 첫 곡을 재생한 곡으로 남긴다', () => {
    const { unmount } = setup();

    fireEvent.click(screen.getByTitle('전체 재생'));
    unmount();

    const { queue, currentMusic } = usePlayerStore.getState();
    expect(queue.map((m) => m.id)).toEqual(['music-1', 'music-2']);
    expect(currentMusic?.id).toBe('music-1');
    expect(loggedEvents()[0]).toMatchObject({ meta: { playedMusicCount: 1 } });
  });

  it('이 게시글의 곡을 재생한 시간만 센다', async () => {
    jest.useFakeTimers();
    const { unmount } = setup();

    act(() => usePlayerStore.setState({ currentMusic: music('music-1'), isPlaying: true }));
    await act(async () => jest.advanceTimersByTimeAsync(2000));
    act(() => usePlayerStore.setState({ currentMusic: music('other'), isPlaying: true }));
    await act(async () => jest.advanceTimersByTimeAsync(2000));
    unmount();

    const { listenMsByMusic } = loggedEvents()[0].meta;
    expect(listenMsByMusic['music-1']).toBeGreaterThan(0);
    expect(listenMsByMusic.other).toBeUndefined();
  });
});

describe('게시글 상세 모달 — 본문 편집', () => {
  const startEdit = () => {
    fireEvent.click(screen.getByTitle('더보기'));
    fireEvent.click(screen.getByText('수정하기'));
  };

  it('작성자가 아니면 편집 메뉴가 없다', () => {
    setup({ viewer: 'me' });

    expect(screen.queryByTitle('더보기')).not.toBeInTheDocument();
  });

  it('고쳐서 저장하면 본문 수정을 요청하고, 성공하면 편집을 끝낸다', async () => {
    updatePost.mockResolvedValue(undefined);
    setup({ viewer: 'author' });

    startEdit();
    fireEvent.change(screen.getByDisplayValue('original'), { target: { value: 'updated' } });
    fireEvent.click(screen.getByText('저장'));

    await waitFor(() => expect(screen.queryByDisplayValue('updated')).not.toBeInTheDocument());
    expect(updatePost).toHaveBeenCalledWith('post-1', { content: 'updated' });
    expect(toast.success).toHaveBeenCalledWith('게시글을 수정했습니다.');
  });

  it('저장이 실패하면 한 번 알리고 편집을 그대로 둔다', async () => {
    updatePost.mockRejectedValue(new Error('fail'));
    setup({ viewer: 'author' });

    startEdit();
    fireEvent.change(screen.getByDisplayValue('original'), { target: { value: 'updated' } });
    fireEvent.click(screen.getByText('저장'));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('게시글을 수정하지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(screen.getByDisplayValue('updated')).toBeInTheDocument();
  });

  it('바뀐 것이 없으면 저장할 수 없고, 취소하면 원래 본문으로 돌아간다', () => {
    setup({ viewer: 'author' });

    startEdit();
    expect(screen.getByText('저장')).toBeDisabled();
    fireEvent.change(screen.getByDisplayValue('original'), { target: { value: 'changed' } });
    fireEvent.click(screen.getByText('취소'));

    expect(screen.queryByText('저장')).not.toBeInTheDocument();
    startEdit();
    expect(screen.getByDisplayValue('original')).toBeInTheDocument();
  });

  it('목록에서 곧바로 편집으로 열면 처음부터 편집이고, 편집할 본문은 게시글 상세 캐시의 값이다', () => {
    setup({ viewer: 'author', initialIsEditing: true, post: makePost({ content: '캐시의 본문' }) });

    expect(screen.getByDisplayValue('캐시의 본문')).toBeInTheDocument();
    expect(screen.getByText('저장')).toBeInTheDocument();
  });
});

describe('게시글 상세 모달 — 창 폭이 바뀔 때', () => {
  it('프로필에서 연 모달은 데스크톱에서 모바일 폭으로 줄면 닫고 그 게시글의 게시물 피드로 옮긴다', () => {
    mockUsePathname.mockReturnValue('/profile/author-1');
    const { rerender } = setup();

    mockUseIsMobile.mockReturnValue(true);
    rerender(<PostCardDetailModal />);

    expect(mockPush).toHaveBeenCalledWith('/profile/author-1/posts?postId=post-1');
    expect(useModalStore.getState().isOpen).toBe(false);
  });

  it('처음부터 모바일 폭이었거나 프로필이 아닌 곳에서 열었으면 옮기지 않는다', () => {
    mockUseIsMobile.mockReturnValue(true);
    mockUsePathname.mockReturnValue('/profile/author-1');
    const first = setup();
    first.rerender(<PostCardDetailModal />);
    first.unmount();

    mockUseIsMobile.mockReturnValue(false);
    mockUsePathname.mockReturnValue('/');
    const second = setup();
    mockUseIsMobile.mockReturnValue(true);
    second.rerender(<PostCardDetailModal />);

    expect(mockPush).not.toHaveBeenCalled();
  });
});

it('작성자를 누르면 모달을 닫고 그 사람의 프로필로 간다', () => {
  setup();

  fireEvent.click(screen.getAllByText('author')[0]!);

  expect(useModalStore.getState().isOpen).toBe(false);
  expect(mockPush).toHaveBeenCalledWith('/profile/author-1');
});

describe('게시글 상세 모달 — 좋아요', () => {
  it('좋아요 수는 게시글 상세 캐시의 값이고, 누르면 바로 반영한 뒤 서버 값으로 맞춘다', async () => {
    addLike.mockResolvedValue({ postId: 'post-1', isLiked: true, likeCount: 10 });
    const { queryClient } = setup();
    expect(screen.getByText('좋아요 3개')).toBeInTheDocument();

    fireEvent.click(screen.getByTitle('좋아요'));

    await waitFor(() => expect(screen.getByText('좋아요 10개')).toBeInTheDocument());
    expect(addLike).toHaveBeenCalledWith({ postId: 'post-1' });
    expect(queryClient.getQueryData(postKeys.detail('post-1'))).toMatchObject({ isLiked: true, likeCount: 10 });
  });

  it('다른 화면에서 바꾼 좋아요도 그대로 보인다(같은 캐시)', async () => {
    const { queryClient } = setup();

    act(() => queryClient.setQueryData<Post>(postKeys.detail('post-1'), (prev) => (prev ? { ...prev, likeCount: 7 } : prev)));

    await waitFor(() => expect(screen.getByText('좋아요 7개')).toBeInTheDocument());
  });

  it('로그인하지 않았으면 좋아요 버튼이 꺼져 있다', async () => {
    const { baseElement } = setup({ viewer: 'guest' });
    await waitFor(() => expect(authMe).toHaveBeenCalled());

    const likeButton = baseElement.querySelector('svg.lucide-heart')?.closest('button');
    expect(likeButton).toHaveAttribute('title', '로그인 후 사용 가능');
    expect(likeButton).toBeDisabled();
  });

  it('좋아요 수를 눌러도 좋아요한 사람 목록을 열지 않는다(모달 위에 모달을 띄우지 않는다)', async () => {
    setup();

    fireEvent.click(screen.getByText('좋아요 3개'));
    await act(async () => undefined);

    expect(getLikedUsers).not.toHaveBeenCalled();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
  });
});

describe('게시글 상세 모달 — 댓글', () => {
  it.each([
    ['넓은 화면은 상세 안에', false, '게시글 상세'],
    ['좁은 화면은 시트에', true, '댓글'],
  ])('%s 댓글 목록을 보여 준다', async (_, isMobile, dialogName) => {
    mockUseIsMobile.mockReturnValue(isMobile);
    getComments.mockResolvedValue([comment('c1', '첫 댓글')]);
    setup();

    expect(await within(screen.getByRole('dialog', { name: dialogName })).findByText('첫 댓글')).toBeInTheDocument();
  });

  it('창이 좁아져 시트로 바뀌어도 쓰던 댓글이 남는다', () => {
    const { rerender } = setup();
    fireEvent.change(commentInput(), { target: { value: '입력 중' } });

    mockUseIsMobile.mockReturnValue(true);
    rerender(<PostCardDetailModal />);

    expect(screen.getByRole('dialog', { name: '댓글' })).toContainElement(commentInput());
    expect(commentInput().value).toBe('입력 중');
  });

  it('Enter로 보내면 댓글을 등록하고 입력창을 비우며, 목록에 바로 보인다', async () => {
    createComment.mockResolvedValue(comment('c-new', '좋은 곡'));
    setup();

    fireEvent.change(commentInput(), { target: { value: '좋은 곡' } });
    fireEvent.keyDown(commentInput(), { key: 'Enter' });

    expect(commentInput().value).toBe('');
    await waitFor(() => expect(createComment).toHaveBeenCalledWith({ postId: 'post-1', content: '좋은 곡' }));
    expect(await screen.findByText('좋은 곡')).toBeInTheDocument();
  });

  it('보내는 요청이 진행 중이면 다시 눌러도 한 번만 보낸다(같은 틱 포함)', async () => {
    createComment.mockReturnValue(new Promise(() => undefined));
    setup();
    fireEvent.change(commentInput(), { target: { value: '한 번만' } });

    act(() => {
      fireEvent.keyDown(commentInput(), { key: 'Enter' });
      fireEvent.click(screen.getByTitle('전송'));
    });

    await waitFor(() => expect(createComment).toHaveBeenCalledTimes(1));
  });

  it('주기적으로 다시 받되, 입력 중이거나 보내는 중이면 받지 않는다', async () => {
    jest.useFakeTimers();
    let finishCreate: (value: ReturnType<typeof comment>) => void = () => undefined;
    createComment.mockReturnValue(
      new Promise((resolve) => {
        finishCreate = resolve;
      }),
    );
    setup();
    await act(async () => jest.advanceTimersByTimeAsync(0));
    const callsAfterOpen = getComments.mock.calls.length;

    await act(async () => jest.advanceTimersByTimeAsync(5000));
    expect(getComments.mock.calls.length).toBe(callsAfterOpen + 1);

    fireEvent.change(commentInput(), { target: { value: '입력 중' } });
    await act(async () => jest.advanceTimersByTimeAsync(15000));
    expect(getComments.mock.calls.length).toBe(callsAfterOpen + 1);

    fireEvent.keyDown(commentInput(), { key: 'Enter' });
    await act(async () => jest.advanceTimersByTimeAsync(15000));
    expect(getComments.mock.calls.length).toBe(callsAfterOpen + 1);

    await act(async () => {
      finishCreate(comment('c-new', '새 댓글'));
      await jest.advanceTimersByTimeAsync(0);
    });
    await act(async () => jest.advanceTimersByTimeAsync(5000));
    expect(getComments.mock.calls.length).toBe(callsAfterOpen + 2);
  });

  it('다른 게시글로 바뀌면 입력 중이던 댓글을 지운다', () => {
    const { queryClient } = setup();
    queryClient.setQueryData(postKeys.detail('post-2'), makePost({ id: 'post-2' }));
    fireEvent.change(commentInput(), { target: { value: '입력 중' } });

    act(() => useModalStore.getState().openModal(MODAL_TYPES.POST_DETAIL, { postId: 'post-2' }));

    expect(commentInput().value).toBe('');
  });
});
