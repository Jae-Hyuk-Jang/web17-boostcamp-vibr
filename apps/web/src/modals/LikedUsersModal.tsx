'use client';

import Avatar from '@/ui/Avatar';
import ListRow from '@/ui/ListRow';
import LoadingSpinner from '@/ui/LoadingSpinner';
import ModalShell from '@/ui/ModalShell';
import StateMessage from '@/ui/StateMessage';
import { MODAL_TYPES, useModalProps, useModalStore } from '@/stores';
import { useLikedUsers } from '@/services/cache/post';
import styles from './LikedUsersModal.module.css';

/** 좋아요한 사람 목록. 게시글 카드의 좋아요 수를 누르면 열리고, 열 때마다 새로 받는다(useLikedUsers) */
export default function LikedUsersModal() {
  const closeModal = useModalStore((s) => s.closeModal);
  const postId = useModalProps(MODAL_TYPES.LIKED_USERS)?.postId ?? '';
  const { data: users, isLoading, refetch } = useLikedUsers(postId);

  const renderBody = () => {
    if (isLoading) return <LoadingSpinner hStyle={styles.loading} />;
    // 전에 받은 목록이 있으면 다시 받기가 실패해도 그 목록을 보여 준다
    if (!users) return <StateMessage title="좋아요 목록을 불러오지 못했습니다." onRetry={() => void refetch()} />;
    if (users.length === 0) return <StateMessage title="좋아요한 사용자가 없습니다." />;

    return (
      <ul className={styles.list}>
        {users.map((u) => (
          <ListRow
            key={u.id}
            media={<Avatar src={u.profileImgUrl} alt="" />}
            title={u.nickname}
            actionTitle="프로필 보기"
            href={`/profile/${u.id}`}
            onClick={closeModal}
          />
        ))}
      </ul>
    );
  };

  return (
    <ModalShell onClose={closeModal} title="좋아요">
      <div className={styles.body}>{renderBody()}</div>
    </ModalShell>
  );
}
