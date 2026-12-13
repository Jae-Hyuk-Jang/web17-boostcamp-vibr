import type { QueryKey } from '@tanstack/react-query';
import { FeedShelfKey } from '@repo/dto/values';
import { createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import {
  authKeys,
  feedKeys,
  invalidationTargets,
  notiKeys,
  nowPlaylistKeys,
  playlistKeys,
  postKeys,
  privacyKeys,
  profileKeys,
  userKeys,
} from '@/queryKeys';
import { invalidateTargets } from './invalidateTargets';

/** 종류마다 캐시를 하나씩 둔다. 이름은 테스트 결과를 읽기 쉽게 하려는 것 */
const SAMPLE_CACHES: Record<string, QueryKey> = {
  '보관함 목록': playlistKeys.mine(),
  '플레이리스트 상세': playlistKeys.detail('pl-1'),
  '게시글 상세': postKeys.detail('post-1'),
  댓글: postKeys.comments('post-1'),
  '좋아요한 사람 목록': postKeys.likedUsers('post-1'),
  '피드 선반': feedKeys.shelves(),
  '피드 이어 불러오기': feedKeys.shelfMore(FeedShelfKey.RECENT, 'cursor-1'),
  '프로필 정보': profileKeys.detail('user-1'),
  '프로필 그리드': profileKeys.grid('user-1'),
  '프로필 게시물 피드': profileKeys.postsFeed('user-1'),
  '팔로우 목록': profileKeys.followList('user-1', 'follower'),
  '사용자 검색': userKeys.search('kim'),
  알림: notiKeys.list(),
  '저장된 재생 큐': nowPlaylistKeys.mine(),
  '로그인 사용자': authKeys.me(),
  '약관 동의 내역': privacyKeys.recentConsents(),
};

/** 캐시를 모두 채운 뒤 targets로 무효화하고, 무효화된 캐시 이름을 돌려준다 */
const invalidatedCachesBy = async (targets: QueryKey[]) => {
  const queryClient = createTestQueryClient();
  Object.values(SAMPLE_CACHES).forEach((queryKey) => queryClient.setQueryData(queryKey, { seeded: true }));

  await invalidateTargets(queryClient, targets);

  return Object.entries(SAMPLE_CACHES)
    .filter(([, queryKey]) => queryClient.getQueryState(queryKey)?.isInvalidated)
    .map(([name]) => name);
};

describe('invalidationTargets — 변경별로 갱신되는 캐시', () => {
  it('플레이리스트가 바뀌거나 지워지면: 보관함, 모든 게시글 상세, 피드, 프로필 그리드·게시물 피드(플레이리스트 상세는 훅이 직접 고친다)', async () => {
    expect(await invalidatedCachesBy(invalidationTargets.playlistChanged())).toEqual([
      '보관함 목록',
      '게시글 상세',
      '피드 선반',
      '피드 이어 불러오기',
      '프로필 그리드',
      '프로필 게시물 피드',
    ]);
  });

  it('새 비공개 플레이리스트를 만들면: 보관함 목록만', async () => {
    expect(await invalidatedCachesBy(invalidationTargets.playlistCreated())).toEqual(['보관함 목록']);
  });

  it('좋아요가 바뀌면: 좋아요한 사람 목록, 프로필 그리드(게시글 상세는 낙관적 업데이트로 고친다)', async () => {
    expect(await invalidatedCachesBy(invalidationTargets.likeChanged())).toEqual(['좋아요한 사람 목록', '프로필 그리드']);
  });

  it('댓글을 달면: 프로필 그리드만(댓글 목록은 낙관적 업데이트로 고친다)', async () => {
    expect(await invalidatedCachesBy(invalidationTargets.commentAdded())).toEqual(['프로필 그리드']);
  });

  it('팔로우가 바뀌면: 프로필 정보, 사용자 검색, 피드(팔로우 목록은 훅이 오래된 것으로만 표시한다)', async () => {
    expect(await invalidatedCachesBy(invalidationTargets.followChanged())).toEqual(['피드 선반', '피드 이어 불러오기', '프로필 정보', '사용자 검색']);
  });

  it('프로필을 고치면: 닉네임이 보이는 게시글 상세·댓글·좋아요한 사람 목록, 피드, 프로필 게시물 피드, 팔로우 목록, 사용자 검색(고친 프로필은 훅이 직접 고친다)', async () => {
    expect(await invalidatedCachesBy(invalidationTargets.profileChanged())).toEqual([
      '게시글 상세',
      '댓글',
      '좋아요한 사람 목록',
      '피드 선반',
      '피드 이어 불러오기',
      '프로필 게시물 피드',
      '팔로우 목록',
      '사용자 검색',
    ]);
  });

  it('약관 동의를 저장하면: 동의 내역만', async () => {
    expect(await invalidatedCachesBy(invalidationTargets.consentChanged())).toEqual(['약관 동의 내역']);
  });

  it('어느 변경도 알림·저장된 재생 큐·로그인 사용자 캐시는 건드리지 않는다', async () => {
    const allTargets = Object.values(invalidationTargets).flatMap((toTargets) => toTargets());
    const invalidated = await invalidatedCachesBy(allTargets);

    expect(invalidated).not.toContain('알림');
    expect(invalidated).not.toContain('저장된 재생 큐');
    expect(invalidated).not.toContain('로그인 사용자');
  });
});
