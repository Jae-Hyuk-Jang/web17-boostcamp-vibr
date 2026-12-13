'use client';

import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ModalShell from '@/components/ui/ModalShell';
import ModalPanel from '@/components/ui/ModalPanel';
import ModalCloseButton from '@/components/ui/ModalCloseButton';
import { ProfileActionButton } from '@/components/profile';
import { DEFAULT_IMAGES } from '@/constants';
import { MODAL_TYPES, useModalProps, useModalStore } from '@/stores';
import { useAuthMe } from '@/hooks/auth/client';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useInfiniteScrollTrigger } from '@/hooks';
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

  const { data, isPending, isError, fetchNextPage, hasNextPage, isFetchingNextPage } = useFollowList(profileUserId, type);

  const ref = useInfiniteScrollTrigger({
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    fetchNextPage: () => {
      void fetchNextPage();
    },
  });

  const items = data?.pages.flatMap((p) => p.items) ?? [];
  const isInitialLoading = isPending;
  const errorMsg = isError ? '오류가 발생했습니다.' : null;

  /** 프로필 클릭 시 해당 프로필 페이지 내비게이션 함수 */
  const handleProfileClick = (profileUserId: string) => {
    closeModal();
    router.push(`/profile/${profileUserId}`);
  };

  return (
    <ModalShell
      onClose={closeModal}
      ariaLabel={title}
      className="flex items-center justify-center bg-primary/40 backdrop-blur-sm p-4 animate-fade-in"
    >
      <ModalPanel className="relative w-full max-w-sm md:max-w-md h-[50vh] animate-scale-up z-10">
        {/* 모달 헤더 영역 */}
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-primary bg-white">
          <h2 className="text-xl font-black text-primary">{title}</h2>
          <ModalCloseButton
            onClick={closeModal}
            className="p-1 hover:bg-grayish rounded-full transition-colors"
            iconClassName="w-6 h-6 text-primary"
          />
        </div>

        {/* 사용자 목록 */}
        {isInitialLoading ? (
          <LoadingSpinner />
        ) : (
          <div className="flex-1 overflow-y-auto p-2">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 py-10">
                <p className="font-bold text-sm">사용자가 없습니다.</p>
              </div>
            ) : (
              <ul className="space-y-1">
                {items.map((user, idx) => {
                  return (
                    <li key={user.id + idx} className="flex items-center justify-between p-3 hover:bg-grayish rounded-xl transition-colors group">
                      <div className="flex items-center flex-1 min-w-0 mr-4">
                        <button onClick={() => handleProfileClick(user.id)} className="relative shrink-0 w-10 h-10">
                          <Image
                            src={user.profileImgUrl || DEFAULT_IMAGES.PROFILE}
                            alt={user.nickname}
                            fill
                            className="rounded-full border border-primary object-cover"
                          />
                        </button>
                        <p className="ml-3 min-w-0 font-bold text-md text-primary truncate">{user.nickname}</p>
                      </div>

                      {/* 사용자별 액션 버튼. 팔로우 여부는 훅이 이 목록의 캐시에서 고친다 */}
                      <ProfileActionButton loggedInUserId={loggedInUserId} profileUserId={user.id} isFollowing={user.isFollowing} renderIn="modal" />
                    </li>
                  );
                })}
              </ul>
            )}
            {/** 무한 스크롤 처리 영역 */}
            {errorMsg && (
              <div className="text-center">
                <p>{errorMsg}</p>
                <p className="text-sm mt-2">다시 시도해주세요.</p>
              </div>
            )}
            {hasNextPage && (
              <div ref={ref}>
                <LoadingSpinner hStyle="py-6" />
              </div>
            )}
          </div>
        )}
      </ModalPanel>
    </ModalShell>
  );
};
