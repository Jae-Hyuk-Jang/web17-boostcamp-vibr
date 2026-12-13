import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { GetUserDto as Profile, PostPreviewDto as PostPreview, PostResponseDto as Post, UserDto } from '@repo/dto';

import { getPostDetail, getUserProfilePosts } from '@/api/internal/post';
import { getUser, updateProfile } from '@/api/internal/user';
import { authKeys, invalidationTargets, postKeys, profileKeys } from '@/queryKeys';
import { invalidateTargets } from '@/utils/invalidateTargets';

/*
 * 프로필을 읽고 바꾸는 훅.
 * - 프로필 정보(닉네임, 소개, 팔로워·팔로잉 수), 게시물 그리드, 게시물 세로 피드를 읽는다.
 * - 닉네임은 프로필 밖에서도 보인다(게시글 작성자, 댓글, 피드 카드, 팔로우 목록, 검색 결과).
 *   그래서 프로필을 고치면 그 캐시들도 함께 갱신한다.
 * - 팔로우 여부와 팔로워·팔로잉 수를 바꾸는 것은 queries/follow.ts가 맡는다.
 */

// 세션 중 잦은 변경 대상이 아니므로, 같은 userId를 다른 진입점에서 다시 열어도 이 시간 내에는
// 캐시를 그대로 재사용한다(불필요한 재요청 방지). usePlaylistDetail/usePostDetail과 동일한 근거로
// 같은 값을 쓴다.
export const PROFILE_STALE_TIME_MS = 60 * 1000;

/** 다음 페이지를 받을 때 로딩 표시가 잠깐이라도 보이게 두는 시간 */
const NEXT_PAGE_SPINNER_MS = 300;

const showSpinnerBriefly = () => new Promise((resolve) => setTimeout(resolve, NEXT_PAGE_SPINNER_MS));

type Page<TItem> = {
  items: TItem[];
  hasNext: boolean;
  nextCursor?: string;
};

/** 프로필 정보 */
export const useProfile = (userId: string, enabled: boolean = true) =>
  useQuery({
    queryKey: profileKeys.detail(userId),
    queryFn: () => getUser(userId),
    enabled: enabled && Boolean(userId),
    staleTime: PROFILE_STALE_TIME_MS,
  });

/** 프로필 게시물 그리드(커버와 좋아요·댓글 수만 있는 요약, 커서 기반 무한 스크롤) */
export const useProfileGrid = (userId: string) =>
  useInfiniteQuery({
    queryKey: profileKeys.grid(userId),
    queryFn: async ({ pageParam }: { pageParam: string | undefined }): Promise<Page<PostPreview>> => {
      if (pageParam !== undefined) await showSpinnerBriefly();
      return getUserProfilePosts(userId, pageParam);
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
  });

/**
 * 프로필 게시물 세로 피드(카드 전체가 필요해 게시글 상세를 하나씩 받는다).
 * 받은 상세로 게시글 상세 캐시도 채운다. 카드는 그 캐시를 보여 주고, 다른 진입점(그리드, 알림 등)이
 * 게시글 id만으로 같은 게시글을 열 때 다시 받지 않는다. 피드를 다시 받으면 상세 캐시도 새 값으로 바뀐다.
 */
export const useProfilePostsFeed = (userId: string) => {
  const queryClient = useQueryClient();
  return useInfiniteQuery({
    queryKey: profileKeys.postsFeed(userId),
    queryFn: async ({ pageParam }: { pageParam: string | undefined }): Promise<Page<Post>> => {
      if (pageParam !== undefined) await showSpinnerBriefly();

      const { items: previews, hasNext, nextCursor } = await getUserProfilePosts(userId, pageParam);
      const posts = await Promise.all(
        previews.map(async (preview) => {
          const detail = await getPostDetail(preview.postId);
          queryClient.setQueryData(postKeys.detail(preview.postId), detail);
          return detail;
        }),
      );
      return { items: posts, hasNext, nextCursor };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
  });
};

type UpdateProfileVariables = { userId: string; nickname: string; bio: string };

/**
 * 내 프로필 수정(닉네임, 소개). 낙관적 업데이트가 아니다. 성공한 뒤에만 반영한다.
 * 서버는 수정된 프로필을 돌려주지 않으므로({ success: true }) 저장을 요청한 값을 내 프로필과 로그인 사용자 캐시에
 * 먼저 넣고, 내 프로필과 닉네임이 보이는 다른 화면은 서버에서 다시 받는다.
 */
export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ nickname, bio }: UpdateProfileVariables) => updateProfile({ nickname, bio }),
    meta: { errorMessage: '프로필을 수정하지 못했습니다.' },
    onSuccess: (_data, { userId, nickname, bio }) => {
      queryClient.setQueryData<Profile>(profileKeys.detail(userId), (profile) => (profile ? { ...profile, nickname, bio } : undefined));
      // 새로 다는 댓글의 작성자 표시가 이 캐시의 닉네임을 쓴다
      queryClient.setQueryData<UserDto | null>(authKeys.me(), (me) => (me && me.id === userId ? { ...me, nickname } : undefined));
      // 화면은 이미 바뀌었으므로 기다리지 않는다(기다리면 다른 화면을 다시 받는 동안 편집 상태가 닫히지 않는다)
      void invalidateTargets(queryClient, [...invalidationTargets.profileChanged(), profileKeys.detail(userId)]);
    },
  });
};
