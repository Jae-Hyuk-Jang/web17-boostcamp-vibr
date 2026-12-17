'use client';

import { useAuthMe } from '@/hooks/auth/client';
import { useProfile, useProfileGrid } from '@/queries/profile';
import { ProfileInfo } from './ProfileInfo';
import ProfilePosts from './ProfilePosts';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import LoadMore from '@/components/ui/LoadMore';
import StateMessage from '@/components/ui/StateMessage';

export default function ProfileView({ userId }: { userId: string }) {
  const { userId: loggedInUserId } = useAuthMe();

  const isMyProfile = loggedInUserId === userId;

  const { data: profile, isPending: isProfilePending, isError: isProfileError, error: profileError } = useProfile(userId);

  const { data, isPending, isFetchNextPageError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useProfileGrid(userId);

  const items = data?.pages.flatMap((p) => p.items) ?? [];

  // 프로필 사용자 정보 렌더링 단계에서 발생하는 에러 throw (게시글 조회 실패는 throw 없이 메시지만 표시)
  if (isProfileError) {
    throw profileError instanceof Error ? profileError : new Error('프로필 로딩 중 에러가 발생했습니다.');
  }

  // 최초 요청 처리 중이거나 프로필 정보가 아직 없을 때
  if (isPending || isProfilePending || !profile) return <LoadingSpinner hStyle="py-16" label="프로필을 불러오는 중..." />;

  return (
    <div className="h-full flex flex-col mx-auto p-6 md:p-10 gap-y-4">
      <ProfileInfo profile={profile} loggedInUserId={loggedInUserId} />
      {/* 받지 못한 것을 "등록된 글이 없습니다"로 보여 주지 않는다 */}
      {data ? (
        <>
          <ProfilePosts posts={items} isMyProfile={isMyProfile} userId={userId} />
          <LoadMore
            hasNextPage={hasNextPage}
            isFetching={isFetchingNextPage}
            isError={isFetchNextPageError}
            onLoadMore={() => void fetchNextPage()}
          />
        </>
      ) : (
        <StateMessage title="게시글을 불러오지 못했습니다." onRetry={() => void refetch()} />
      )}
    </div>
  );
}
