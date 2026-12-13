'use client';

import { useCallback } from 'react';
import { isAxiosError } from 'axios';
import { queryOptions, useIsMutating, useMutation, useQuery, useQueryClient, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import type { GetCommentsResDto, LikedUserDto, LikeStateResDto, PostResponseDto as Post, UserDto } from '@repo/dto';
import { createPost, deletePost, getPostDetail, updatePost } from '@/api/internal/post';
import { addLike, getLikedUsers, removeLike } from '@/api/internal/like';
import { createComment, getComments } from '@/api/internal/comment';
import { invalidationTargets, playlistKeys, postKeys } from '@/queryKeys';
import { invalidateTargets } from '@/utils/invalidateTargets';

/*
 * 게시글(공개된 플레이리스트의 반응 기록)을 읽고 바꾸는 훅. 화면은 이 파일의 훅을 쓰고 게시글·좋아요·댓글 API를 직접 부르지 않는다.
 * - 게시글 상세 캐시(postKeys.detail)가 좋아요·댓글 수·본문을 보여 주는 단일 출처다. 카드와 상세 모달이 같은 캐시를
 *   읽으므로 한쪽에서 바꾸면 다른 쪽에도 바로 보인다. 이 값을 컴포넌트 상태로 복사해 두지 않는다.
 * - 게시글 쓰기 API는 실제로는 연결된 플레이리스트를 바꾼다(글쓰기 = 공개 플레이리스트 만들기, 삭제 = 비공개 전환,
 *   본문 수정 = 소개 글 수정). 그래서 갱신 범위는 플레이리스트가 바뀌었을 때(invalidationTargets.playlistChanged)와
 *   같고, 연결된 플레이리스트의 상세도 함께 갱신한다.
 * - 좋아요와 댓글은 화면에 먼저 반영하고(낙관적 업데이트), 요청이 끝나면 서버 값으로 맞춘다. 좋아요는 응답에 담긴
 *   반영 직후의 상태로, 댓글은 다음 폴링이 받아 온 목록으로 맞춘다. 숫자를 보여 주는 다른 화면은 기다리지 않고 갱신한다.
 * 실패 알림은 공용 오류 처리(queryClient.ts)가 meta.errorMessage로 한 번 띄운다.
 */

// 게시글 상세는 자주 바뀌지 않으므로, 같은 게시글을 다른 진입점(모달·편집 등)에서 다시 열어도 이 시간 동안은 캐시를 쓴다
const POST_DETAIL_STALE_TIME_MS = 60 * 1000;

const postDetailQuery = (postId: string) =>
  queryOptions({
    queryKey: postKeys.detail(postId),
    queryFn: () => getPostDetail(postId),
    staleTime: POST_DETAIL_STALE_TIME_MS,
  });

type PostDetailParams = {
  enabled: boolean;
  postId?: string;
  passedPost?: Post;
};

type PostDetailResult = {
  post: Post | null;
  isLoading: boolean;
  error: string | null;
};

/** 게시글 상세. 목록에서 넘겨받은 게시글(passedPost)이 같은 게시글이면 받아 오지 않고 그 값으로 캐시를 채운다 */
export const usePostDetail = ({ enabled, postId, passedPost }: PostDetailParams): PostDetailResult => {
  const matchedPost = postId && passedPost && passedPost.id === postId ? passedPost : undefined;

  const {
    data,
    isPending,
    isError,
    error: queryError,
  } = useQuery({
    ...postDetailQuery(postId ?? ''),
    // 넘겨받은 게시글이 같으면 받아 오지 않는다(initialData가 받아 오지 않고도 캐시를 채운다)
    enabled: enabled && Boolean(postId) && !matchedPost,
    initialData: matchedPost,
  });

  const post = enabled && postId ? (data ?? null) : null;
  const isLoading = enabled && Boolean(postId) && !matchedPost && isPending;
  const error = !enabled
    ? null
    : !postId
      ? 'postId is missing'
      : // 이미 보여 주던 게시글이 있으면, 다시 받기가 실패해도 화면을 오류로 바꾸지 않는다
        isError && !data
        ? queryError instanceof Error
          ? queryError.message
          : 'failed to fetch post detail'
        : null;

  return { post, isLoading, error };
};

/**
 * 목록 항목(카드)이 게시글 상세 캐시를 구독만 한다. 받아 오지 않고(enabled: false) 넘겨받은 게시글로 캐시를 채워,
 * 상세 모달이나 좋아요가 같은 캐시를 고치면 그 값을 그대로 보여 준다.
 */
export const usePostCacheSync = (postId: string, passedPost: Post): { post: Post } => {
  const { data } = useQuery({ ...postDetailQuery(postId), enabled: false, initialData: passedPost });
  return { post: data ?? passedPost };
};

/** 플레이리스트가 바뀌었을 때의 갱신 범위에, 연결된 플레이리스트의 상세를 더한다 */
const targetsOfLinkedPlaylist = (playlistId: string) => [...invalidationTargets.playlistChanged(), playlistKeys.detail(playlistId)];

/** 글쓰기. 서버가 공개 플레이리스트와 반응 기록을 함께 만든다 */
export const useCreatePost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) => createPost(formData),
    meta: { errorMessage: '게시글을 등록하지 못했습니다.' },
    onSuccess: () => invalidateTargets(queryClient, invalidationTargets.playlistChanged()),
  });
};

/**
 * 게시글 삭제. 서버는 연결된 플레이리스트를 비공개로 바꾸고 데이터는 남긴다.
 * 그래서 피드와 프로필에서는 빠지고, 보관함에는 비공개 플레이리스트로 남는다.
 */
export const useDeletePost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ postId }: { postId: string; playlistId: string }) => deletePost(postId),
    meta: { errorMessage: '게시글을 삭제하지 못했습니다.' },
    onSuccess: (_data, { playlistId }) => invalidateTargets(queryClient, targetsOfLinkedPlaylist(playlistId)),
  });
};

/** 게시글 본문 수정. 서버는 연결된 플레이리스트의 소개 글을 고친다 */
export const useUpdatePostContent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, content }: { postId: string; playlistId: string; content: string }) => updatePost(postId, { content }),
    meta: { errorMessage: '게시글을 수정하지 못했습니다.' },
    onSuccess: async (_data, { postId, playlistId, content }) => {
      // 목록에서 넘겨받은 값으로 연 상세는 조회를 꺼 두어 다시 받지 않으므로, 본문은 캐시에 직접 반영한다
      queryClient.setQueryData<Post>(postKeys.detail(postId), (prev) => (prev ? { ...prev, content } : prev));
      await invalidateTargets(queryClient, targetsOfLinkedPlaylist(playlistId));
    },
  });
};

type LikeVariables = { postId: string; isLiked: boolean };

/** 서버가 "이미 그 상태"라며 거절했는지. 다른 탭·기기에서 먼저 바꾼 경우로, 좋아요는 409, 취소는 404가 온다 */
const isAlreadyInLikeState = (error: unknown, isLiked: boolean) => isAxiosError(error) && error.response?.status === (isLiked ? 409 : 404);

/**
 * 게시글 상세를 서버에서 다시 받아 캐시를 덮는다. 카드와 카드에서 연 모달은 상세 조회를 꺼 두어(enabled: false)
 * 무효화로는 다시 받지 않으므로 직접 받는다. 실패하면 지금 값을 그대로 둔다.
 */
const refetchPostDetail = (queryClient: QueryClient, postId: string) =>
  queryClient.fetchQuery({ ...postDetailQuery(postId), staleTime: 0 }).catch(() => undefined);

/**
 * 좋아요 토글. 순서는 "먼저 반영 → 요청 → 서버 값으로 맞추기"다.
 * - 먼저 반영: 게시글 상세 캐시의 좋아요 상태를 바꾼다(카드와 상세 모달이 같은 캐시를 본다).
 * - 성공: 서버가 좋아요를 반영한 같은 트랜잭션에서 읽어 응답에 담아 준 상태로 덮는다(그 사이 다른 사람의 좋아요 포함).
 * - 이미 그 상태(409·404): 실패가 아니다. 원하던 상태 그대로 두고, 정확한 숫자는 상세를 다시 받아 맞춘다.
 * - 그 밖의 실패: 좋아요 상태만 누르기 전으로 되돌리고 알린다.
 * 같은 게시글의 좋아요 요청이 진행 중이면 어느 화면에서 눌러도 무시한다. 겹치면 서버가 거절하고, 응답으로 맞출 때
 * 순서가 뒤바뀔 수 있기 때문이다. 진행 중 여부는 요청을 보내는 순간 기록되므로 같은 틱의 연타도 막는다.
 */
export const useTogglePostLike = (postId: string) => {
  const queryClient = useQueryClient();
  const isPending = useIsMutating({ mutationKey: postKeys.like(postId) }) > 0;

  const { mutate } = useMutation({
    mutationKey: postKeys.like(postId),
    mutationFn: async (like: LikeVariables): Promise<LikeStateResDto | null> => {
      try {
        return like.isLiked ? await addLike({ postId: like.postId }) : await removeLike(like.postId);
      } catch (error) {
        if (isAlreadyInLikeState(error, like.isLiked)) return null;
        throw error;
      }
    },
    meta: { errorMessage: '좋아요를 반영하지 못했습니다.' },
    onMutate: async (like) => {
      const queryKey = postKeys.detail(like.postId);
      // 진행 중인 상세 조회(창 포커스 때 다시 받기 등)가 늦게 끝나며 반영한 값을 덮지 않게 먼저 취소한다
      await queryClient.cancelQueries({ queryKey });
      const prev = queryClient.getQueryData<Post>(queryKey);
      queryClient.setQueryData<Post>(queryKey, (post) =>
        post ? { ...post, isLiked: like.isLiked, likeCount: post.likeCount + (like.isLiked ? 1 : -1) } : post,
      );
      return { prev };
    },
    onError: (_error, like, context) => {
      const prev = context?.prev;
      if (!prev) return;
      // 그 사이 바뀐 댓글 수·본문은 두고 좋아요 상태만 되돌린다
      queryClient.setQueryData<Post>(postKeys.detail(like.postId), (post) =>
        post ? { ...post, isLiked: prev.isLiked, likeCount: prev.likeCount } : post,
      );
    },
    onSuccess: async (state, like) => {
      const queryKey = postKeys.detail(like.postId);
      if (state) {
        // 요청을 기다리는 동안 시작된 상세 조회가 옛 값을 들고 늦게 끝나며 덮지 않게 먼저 취소한다
        await queryClient.cancelQueries({ queryKey });
        queryClient.setQueryData<Post>(queryKey, (post) => (post ? { ...post, isLiked: state.isLiked, likeCount: state.likeCount } : post));
      } else {
        void refetchPostDetail(queryClient, like.postId);
      }
      // 화면은 이미 바뀌었으므로 기다리지 않는다(기다리면 다른 화면을 다시 받는 동안 버튼이 잠긴다)
      void invalidateTargets(queryClient, invalidationTargets.likeChanged());
    },
  });

  const toggleLike = useCallback(() => {
    if (queryClient.isMutating({ mutationKey: postKeys.like(postId) }) > 0) return;
    const post = queryClient.getQueryData<Post>(postKeys.detail(postId));
    if (!post) return;
    mutate({ postId, isLiked: !post.isLiked });
  }, [queryClient, postId, mutate]);

  return { toggleLike, isPending };
};

const EMPTY_LIKED_USERS: LikedUserDto[] = [];

type LikedUsersResult = {
  users: LikedUserDto[];
  isLoading: boolean;
  errorMsg: string | null;
  refetch: () => void;
};

/**
 * 좋아요한 사람 목록. 목록을 열 때(enabled)마다 새로 받는다(staleTime: 0). 다른 사람의 좋아요는 이 화면이 알 수
 * 없기 때문이다. 전에 받은 목록이 있으면 새로 받는 동안 그 목록을 보여 주고, 다시 받기가 실패해도 그대로 둔다.
 */
export const useLikedUsers = (postId: string, enabled: boolean): LikedUsersResult => {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: postKeys.likedUsers(postId),
    queryFn: () => getLikedUsers(postId),
    enabled: enabled && Boolean(postId),
    staleTime: 0,
  });

  return {
    users: data ?? EMPTY_LIKED_USERS,
    isLoading,
    errorMsg: isError && data === undefined ? '좋아요 목록을 불러오지 못했습니다.' : null,
    refetch: () => void refetch(),
  };
};

/** 댓글 하나. dto가 이 모양에 이름을 붙여 내보내지 않아 여기서 이름을 붙인다 */
export type PostComment = GetCommentsResDto['comments'][number];

/** 응답 모양이 어긋나도 화면이 깨지지 않게 댓글 배열만 꺼낸다 */
const toCommentList = (res: unknown): PostComment[] => {
  if (!res || typeof res !== 'object') return [];
  const list = (res as { comments?: unknown }).comments;
  return Array.isArray(list) ? (list as PostComment[]) : [];
};

/** 게시글 상세의 댓글 수를 댓글 목록 길이에 맞춘다. 같으면 건드리지 않는다(상세 캐시를 괜히 새로 받은 것처럼 만들지 않게) */
const syncCommentCount = (queryClient: QueryClient, postId: string, count: number) => {
  const post = queryClient.getQueryData<Post>(postKeys.detail(postId));
  if (!post || post.commentCount === count) return;
  queryClient.setQueryData<Post>(postKeys.detail(postId), { ...post, commentCount: count });
};

/** 댓글 목록 캐시를 고치고, 게시글 상세의 댓글 수도 함께 맞춘다 */
const updateComments = (queryClient: QueryClient, postId: string, update: (prev: PostComment[]) => PostComment[]) => {
  const next = queryClient.setQueryData<PostComment[]>(postKeys.comments(postId), (prev = []) => update(prev));
  if (next) syncCommentCount(queryClient, postId, next.length);
};

type PostCommentsOptions = {
  enabled: boolean;
  /** 다시 받을 간격. 받을 때마다 다시 계산하므로 입력 중·탭 숨김 같은 화면 상태에 따라 바꿀 수 있다 */
  refetchInterval: () => number | false;
};

/**
 * 댓글 목록. 받아 올 때마다 게시글 상세의 댓글 수를 목록 길이에 맞춘다.
 * 목록을 받기 전이나 조회가 취소됐을 때는 댓글 수를 건드리지 않는다(댓글을 다는 중에 취소된 옛 목록이 숫자를 덮지 않게).
 */
export const usePostComments = (postId: string, { enabled, refetchInterval }: PostCommentsOptions): UseQueryResult<PostComment[]> => {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: postKeys.comments(postId),
    queryFn: async ({ signal }) => {
      const comments = toCommentList(await getComments(postId));
      if (!signal.aborted) syncCommentCount(queryClient, postId, comments.length);
      return comments;
    },
    enabled,
    refetchInterval,
  });
};

type CreateCommentVariables = { postId: string; content: string; author: UserDto };

/**
 * 댓글 달기. 목록에 바로 보이게 임시 댓글을 넣고 댓글 수를 맞춘다. 성공하면 임시 id만 서버 id로 바꾸고,
 * 실패하면 그 댓글만 뺀다(그 사이 받아 온 다른 댓글은 그대로 둔다).
 */
export const useCreateComment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, content }: CreateCommentVariables) => createComment({ postId, content }),
    meta: { errorMessage: '댓글을 등록하지 못했습니다.' },
    onMutate: async ({ postId, content, author }) => {
      // 진행 중인 댓글 조회가 늦게 끝나며 방금 넣은 댓글을 덮지 않게 먼저 취소한다
      await queryClient.cancelQueries({ queryKey: postKeys.comments(postId) });
      const tmpId = `tmp-${Date.now()}`;
      updateComments(queryClient, postId, (prev) => [...prev, { id: tmpId, content, createdAt: new Date().toISOString(), author }]);
      return { tmpId };
    },
    onSuccess: ({ id }, { postId }, context) => {
      // 다시 받지 않고 id만 바꾼다. 서버 목록에 새 댓글이 아직 없을 때 방금 쓴 댓글이 사라지는 문제(#39)를 막는다
      updateComments(queryClient, postId, (prev) => prev.map((comment) => (comment.id === context.tmpId ? { ...comment, id } : comment)));
      void invalidateTargets(queryClient, invalidationTargets.commentAdded());
    },
    onError: (_error, { postId }, context) => {
      if (!context) return;
      updateComments(queryClient, postId, (prev) => prev.filter((comment) => comment.id !== context.tmpId));
    },
  });
};
