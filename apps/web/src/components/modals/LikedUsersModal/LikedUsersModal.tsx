'use client';

import { useRouter } from 'next/navigation';

import Avatar from '@/components/ui/Avatar';
import ListRow from '@/components/ui/ListRow';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ModalShell from '@/components/ui/ModalShell';
import StateMessage from '@/components/ui/StateMessage';
import { MODAL_TYPES, useModalProps, useModalStore } from '@/stores';
import { useLikedUsers } from '@/queries/post';

/** 좋아요한 사람 목록. 게시글 카드의 좋아요 수를 누르면 열리고, 열 때마다 새로 받는다(useLikedUsers) */
export const LikedUsersModal = () => {
  const closeModal = useModalStore((s) => s.closeModal);
  const postId = useModalProps(MODAL_TYPES.LIKED_USERS)?.postId ?? '';
  const router = useRouter();
  const { users, isLoading, errorMsg, refetch: onRetry } = useLikedUsers(postId, true);

  const handleUserClick = (userId: string) => {
    closeModal();
    router.push(`/profile/${userId}`);
  };

  const renderBody = () => {
    if (isLoading) return <LoadingSpinner hStyle="py-10" />;
    if (errorMsg) return <StateMessage title={errorMsg} onRetry={onRetry} />;
    if (users.length === 0) return <StateMessage title="좋아요한 사용자가 없습니다." />;

    return (
      <ul className="space-y-1">
        {users.map((u) => (
          <ListRow
            key={u.id}
            media={<Avatar src={u.profileImgUrl} alt="" />}
            title={u.nickname}
            actionTitle="프로필 보기"
            onClick={() => handleUserClick(u.id)}
          />
        ))}
      </ul>
    );
  };

  return (
    <ModalShell onClose={closeModal} title="좋아요">
      <div className="flex-1 overflow-y-auto p-2">{renderBody()}</div>
    </ModalShell>
  );
};
