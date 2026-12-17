'use client';

import Avatar from '@/components/ui/Avatar';
import ListRow from '@/components/ui/ListRow';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import LoadMore from '@/components/ui/LoadMore';
import ModalShell from '@/components/ui/ModalShell';
import StateMessage from '@/components/ui/StateMessage';
import { ProfileActionButton } from '@/components/profile';
import { MODAL_TYPES, useModalProps, useModalStore } from '@/stores';
import { useAuthMe } from '@/hooks/auth/client';
import { useRouter } from 'next/navigation';
import { useFollowList } from '@/queries/follow';
import type { FollowListType } from '@/queries/follow';

interface UserListModalProps {
  /** 팔로워 목록인지 팔로잉 목록인지 */
  type: FollowListType;
}

const TITLES = { follower: '팔로워 목록', following: '팔로잉 목록' } as const satisfies Record<FollowListType, string>;
const MODAL_TYPE_OF = { follower: MODAL_TYPES.FOLLOWER_USER, following: MODAL_TYPES.FOLLOWING_USER } as const;

export const UserListModal = ({ type }: UserListModalProps) => {
  const closeModal = useModalStore((s) => s.closeModal);
  const profileUserId = useModalProps(MODAL_TYPE_OF[type])?.profileUserId ?? '';
  const title = TITLES[type];

  const router = useRouter();
  const { userId: loggedInUserId } = useAuthMe();

  const { data, isPending, isFetchNextPageError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useFollowList(profileUserId, type);

  const items = data?.pages.flatMap((p) => p.items) ?? [];

  /** 프로필 클릭 시 해당 프로필 페이지 내비게이션 함수 */
  const handleProfileClick = (profileUserId: string) => {
    closeModal();
    router.push(`/profile/${profileUserId}`);
  };

  return (
    <ModalShell onClose={closeModal} title={title}>
      {isPending ? (
        <LoadingSpinner />
      ) : (
        <div className="flex-1 overflow-y-auto p-2">
          {/* 받지 못한 것을 "사용자가 없습니다"로 보여 주지 않는다 */}
          {!data && <StateMessage title="목록을 불러오지 못했습니다." onRetry={() => void refetch()} />}
          {data && items.length === 0 && <StateMessage title="사용자가 없습니다." />}
          <ul className="space-y-1">
            {items.map((user) => (
              <ListRow
                key={user.id}
                media={<Avatar src={user.profileImgUrl} alt="" />}
                title={user.nickname}
                actionTitle="프로필 보기"
                onClick={() => handleProfileClick(user.id)}
                // 팔로우 여부는 훅이 이 목록의 캐시에서 고친다
                after={
                  <ProfileActionButton loggedInUserId={loggedInUserId} profileUserId={user.id} isFollowing={user.isFollowing} renderIn="modal" />
                }
              />
            ))}
          </ul>
          <LoadMore
            hasNextPage={hasNextPage}
            isFetching={isFetchingNextPage}
            isError={isFetchNextPageError}
            onLoadMore={() => void fetchNextPage()}
          />
        </div>
      )}
    </ModalShell>
  );
};
