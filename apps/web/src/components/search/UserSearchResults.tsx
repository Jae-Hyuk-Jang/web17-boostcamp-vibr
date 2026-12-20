'use client';

import { memo } from 'react';
import type { SearchUserDto } from '@repo/dto';
import { useToggleFollow } from '@/services/cache/follow';
import Avatar from '@/ui/Avatar';
import Button from '@/ui/Button';
import ListRow from '@/ui/ListRow';
import styles from './UserSearchResults.module.css';

type Props = {
  users: SearchUserDto[];
  meId: string | null;
  isAuthenticated: boolean;
};

function UserSearchResults({ users, meId, isAuthenticated }: Props) {
  return (
    <ul className={styles.list}>
      {users.map((u) => (
        <UserItem key={u.id} user={u} isMe={u.id === meId} disabledFollow={!isAuthenticated} />
      ))}
    </ul>
  );
}

// React Compiler가 켜져 있어도 남기는 memo. 검색창에 글자를 칠 때마다 부모(Search)가 다시 그리는데,
// 이 목록은 부모의 그리기 함수 안에서 만들어져 컴파일러가 캐시하지 못한다. 결과가 그대로면 항목을 다시 그리지 않는다
export default memo(UserSearchResults);

type UserItemProps = {
  user: SearchUserDto;
  disabledFollow: boolean;

  /** 현재 로그인 사용자 여부 */
  isMe: boolean;
};

function UserItem({ user, disabledFollow, isMe }: UserItemProps) {
  // 팔로우 여부는 검색 결과 캐시의 값이다. 훅이 그 캐시를 먼저 고치므로 스크롤로 항목이 다시 그려져도 유지된다
  const { toggleFollow, isPending: isSubmitting } = useToggleFollow(user.id);

  return (
    <ListRow
      media={<Avatar src={user.profileImgUrl} alt="" size="lg" />}
      title={user.nickname}
      actionTitle={isMe ? '내 프로필' : '프로필 보기'}
      href={`/profile/${user.id}`}
      after={
        isMe ? (
          <Button variant="secondary" size="sm" disabled>
            ME
          </Button>
        ) : (
          <Button
            variant={user.isFollowing ? 'secondary' : 'primary'}
            size="sm"
            onClick={() => toggleFollow(user.isFollowing)}
            disabled={disabledFollow}
            isLoading={isSubmitting}
          >
            {user.isFollowing ? '팔로우 중' : '팔로우'}
          </Button>
        )
      }
    />
  );
}
