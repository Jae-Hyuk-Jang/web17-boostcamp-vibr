import type { QueryKey } from '@tanstack/react-query';
import type { FeedShelfKey } from '@repo/dto/values';

/*
 * TanStack Query 쿼리 키. 새 키도 이 파일에 추가한다.
 * - 엔터티마다 키 객체 하나를 두고, 엔터티 전체를 가리키는 all과 구체적인 키 함수를 둔다.
 * - 배열은 [엔터티, 종류, ...인자] 순서로 만든다. 그래서 all이나 [엔터티, 종류] 접두사 하나로
 *   관련 캐시를 한꺼번에 무효화할 수 있다. 접두사가 필요하면 details()처럼 복수형 함수를 둔다.
 * - 변경별로 어떤 캐시를 갱신할지는 맨 아래 invalidationTargets에서 함께 정한다.
 */

/** 플레이리스트. all로 무효화하면 내 목록과 상세가 함께 새로 고쳐진다 */
export const playlistKeys = {
  all: ['playlist'] as const,
  /** 로그인한 사용자의 플레이리스트 목록(보관함) */
  mine: () => [...playlistKeys.all, 'mine'] as const,
  /** 플레이리스트 상세 */
  detail: (playlistId: string) => [...playlistKeys.all, 'detail', playlistId] as const,
  /** 이름 바꾸기 요청(mutation) 키. 캐시가 아니라, 같은 플레이리스트의 이름 바꾸기가 진행 중인지 확인하는 데 쓴다 */
  rename: (playlistId: string) => [...playlistKeys.all, 'rename', playlistId] as const,
};

/** 반응 기록(게시글). 공개된 플레이리스트에 붙은 좋아요·댓글의 기준이며, 코드에서는 post라는 이름을 유지한다 */
export const postKeys = {
  all: ['post'] as const,
  /** 모든 게시글 상세(무효화용 접두사) */
  details: () => [...postKeys.all, 'detail'] as const,
  /** 게시글 상세(플레이리스트 요약, 좋아요·댓글 수, 내가 좋아요했는지) */
  detail: (postId: string) => [...postKeys.details(), postId] as const,
  /** 댓글 목록 */
  comments: (postId: string) => [...postKeys.all, 'comments', postId] as const,
  /** 모든 좋아요한 사람 목록(무효화용 접두사) */
  likedUserLists: () => [...postKeys.all, 'likedUsers'] as const,
  /** 좋아요한 사람 목록 */
  likedUsers: (postId: string) => [...postKeys.likedUserLists(), postId] as const,
  /** 좋아요 요청(mutation) 키. 캐시가 아니라, 같은 게시글의 좋아요 요청이 진행 중인지 확인하는 데 쓴다 */
  like: (postId: string) => [...postKeys.all, 'like', postId] as const,
  /** 댓글 달기 요청(mutation) 키. 같은 게시글의 댓글 요청이 진행 중인지 확인하는 데 쓴다 */
  createComment: (postId: string) => [...postKeys.all, 'createComment', postId] as const,
};

/** 홈 피드. all로 무효화하면 선반과 이어 불러온 페이지가 함께 새로 고쳐진다 */
export const feedKeys = {
  all: ['feed'] as const,
  /** 홈 선반 목록(선반마다 첫 페이지) */
  shelves: () => [...feedKeys.all, 'shelves'] as const,
  /** 선반 하나의 카드 페이지들(첫 페이지는 선반 목록이 준 것으로 시작한다) */
  shelf: (shelf: FeedShelfKey) => [...feedKeys.all, 'shelf', shelf] as const,
};

/** 사용자 프로필 화면 */
/** 팔로우 목록의 종류. follower는 그 사용자를 팔로우하는 사람들, following은 그 사용자가 팔로우하는 사람들 */
export type FollowListType = 'follower' | 'following';

export const profileKeys = {
  all: ['profile'] as const,
  /** 모든 사용자의 프로필 정보(무효화용 접두사) */
  details: () => [...profileKeys.all, 'detail'] as const,
  /** 프로필 정보(닉네임, 소개, 팔로워·팔로잉 수 등) */
  detail: (userId: string) => [...profileKeys.details(), userId] as const,
  /** 모든 사용자의 게시물 목록(무효화용 접두사) */
  postLists: () => [...profileKeys.all, 'posts'] as const,
  /** 프로필 게시물 목록. 격자와 세로 피드가 함께 쓴다 */
  posts: (userId: string) => [...profileKeys.postLists(), userId] as const,
  /** 모든 팔로워·팔로잉 목록(무효화용 접두사) */
  followLists: () => [...profileKeys.all, 'follow-list'] as const,
  /** 한 사용자의 팔로워 목록 또는 팔로잉 목록 */
  followList: (profileUserId: string, type: FollowListType) => [...profileKeys.followLists(), profileUserId, type] as const,
};

/**
 * 외부 음악 검색(iTunes·YouTube)의 결과. 우리 서버의 데이터가 아니라 어떤 변경으로도 바뀌지 않아
 * invalidationTargets에 넣지 않는다
 */
export const musicKeys = {
  all: ['music'] as const,
  /** iTunes 곡 검색 결과 */
  itunesSearch: (trimmedQuery: string) => [...musicKeys.all, 'itunes-search', trimmedQuery] as const,
  /** YouTube 영상 검색 결과 */
  youtubeSearch: (trimmedQuery: string) => [...musicKeys.all, 'youtube-search', trimmedQuery] as const,
};

/** 사용자 */
export const userKeys = {
  all: ['user'] as const,
  /** 모든 닉네임 검색 결과(접두사) */
  searches: () => [...userKeys.all, 'search'] as const,
  /** 닉네임 검색 결과 */
  search: (trimmedQuery: string) => [...userKeys.searches(), trimmedQuery] as const,
  /** 모든 팔로우 요청(mutation) 키의 접두사. 진행 중인 팔로우 요청이 있는지 확인하는 데 쓴다 */
  follows: () => [...userKeys.all, 'follow'] as const,
  /** 팔로우 요청(mutation) 키. 캐시가 아니라, 같은 사용자에 대한 팔로우 요청이 진행 중인지 확인하는 데 쓴다 */
  follow: (userId: string) => [...userKeys.follows(), userId] as const,
};

/** 알림 */
export const notiKeys = {
  all: ['noti'] as const,
  /** 내 알림 목록 */
  list: () => [...notiKeys.all, 'list'] as const,
};

/** 서버에 저장되는 재생 큐 */
export const nowPlaylistKeys = {
  all: ['now-playlist'] as const,
  /** 로그인한 사용자의 저장된 재생 큐 */
  mine: () => [...nowPlaylistKeys.all, 'mine'] as const,
};

/** 약관 동의 */
export const privacyKeys = {
  all: ['privacy'] as const,
  /** 약관별 가장 최근 동의 내역 */
  recentConsents: () => [...privacyKeys.all, 'recentConsents'] as const,
};

/** 로그인 사용자 */
export const authKeys = {
  all: ['auth'] as const,
  /** 로그인한 사용자 정보(/user/me) */
  me: () => [...authKeys.all, 'me'] as const,
};

/*
 * 변경별로 무효화할 키(접두사). 새 캐시를 추가하면, 어떤 변경 뒤에 갱신돼야 하는지도 여기서 함께 정한다.
 * 무효화하면 화면에 떠 있는 쿼리만 다시 받고 나머지는 다음에 쓸 때 다시 받는다.
 * 실행은 각 mutation 훅이 invalidateTargets(utils/invalidateTargets.ts)로 한다.
 */
export const invalidationTargets = {
  /**
   * 플레이리스트의 제목·곡·소개 글·공개 상태가 바뀌거나 플레이리스트를 지웠을 때.
   * 클라이언트는 반응 기록 id를 모르므로 게시글 상세는 전부 갱신한다.
   * 바뀐 플레이리스트 자신의 상세는 여기서 다시 받지 않고 각 훅이 직접 고친다. 열린 화면이 연달아 고칠 때
   * 이전 순서로 되돌아가 보이거나, 지운 플레이리스트를 다시 받아 404가 나지 않게 하려는 것이다.
   */
  playlistChanged: (): QueryKey[] => [playlistKeys.mine(), postKeys.details(), feedKeys.all, profileKeys.postLists()],
  /** 새 비공개 플레이리스트를 만들었을 때. 피드와 프로필에는 나오지 않는다 */
  playlistCreated: (): QueryKey[] => [playlistKeys.mine()],
  /**
   * 좋아요가 바뀌었을 때. 좋아요 수는 게시글 상세 캐시에 있고(낙관적 업데이트 뒤 응답 값으로 덮는다), 프로필 격자와 카드도
   * 그 캐시를 보여 주므로 다시 받지 않는다. 좋아요한 사람 목록만 갱신한다.
   * 댓글을 달았을 때는 갱신할 것이 없다. 댓글 수는 댓글 목록을 고칠 때 게시글 상세 캐시에서 함께 맞춘다.
   */
  likeChanged: (): QueryKey[] => [postKeys.likedUserLists()],
  /**
   * 팔로우가 바뀌었을 때. "팔로우한 사람" 선반만 다시 받는다. 팔로워·팔로잉 수는 응답에 담긴 반영 직후의 값으로 덮고,
   * 검색 결과의 팔로우 여부는 훅이 먼저 고쳐 둔다(queries/follow.ts).
   * 팔로우 목록은 여기서 다시 받지 않고 훅이 오래된 것으로만 표시한다. 열려 있는 목록을 바로
   * 다시 받으면 방금 팔로우를 취소한 사람이 목록에서 사라져, 잘못 눌렀을 때 되돌릴 수 없다.
   */
  followChanged: (): QueryKey[] => [feedKeys.all],
  /** 팔로우 요청이 실패했을 때. 서버의 상태를 모르므로 수와 팔로우 여부가 보이는 프로필, 검색 결과도 다시 받는다 */
  followFailed: (): QueryKey[] => [profileKeys.details(), userKeys.all, feedKeys.all],
  /**
   * 프로필(닉네임·소개)을 고쳤을 때. 닉네임이 작성자로 보이는 게시글 상세와 댓글, 피드 카드, 프로필 게시물 피드,
   * 팔로우 목록, 검색 결과. 고친 사람의 프로필 정보와 로그인 사용자 캐시는 훅이 직접 고친다(queries/profile.ts).
   */
  profileChanged: (): QueryKey[] => [postKeys.all, feedKeys.all, profileKeys.postLists(), profileKeys.followLists(), userKeys.all],
  /** 약관 동의를 저장했을 때. 저장한 값은 훅이 먼저 캐시에 넣고(queries/privacy.ts), 서버 값으로 다시 맞춘다 */
  consentChanged: (): QueryKey[] => [privacyKeys.all],
};
