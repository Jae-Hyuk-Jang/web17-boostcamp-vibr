'use client';

import { useRouter } from 'next/navigation';
import type { SearchUsersResDto } from '@repo/dto';

import { useToggleFollow } from '@/queries/follow';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import ListRow from '@/components/ui/ListRow';

type SearchUser = SearchUsersResDto['users'][number];

type Props = {
  user: SearchUser;
  disabledFollow: boolean;

  /** 현재 로그인 사용자 여부 */
  isMe: boolean;
};

export default function UserItem({ user, disabledFollow, isMe }: Props) {
  const router = useRouter();
  // 팔로우 여부는 검색 결과 캐시의 값이다. 훅이 그 캐시를 먼저 고치므로 스크롤로 항목이 다시 그려져도 유지된다
  const { toggleFollow, isPending: isSubmitting } = useToggleFollow(user.id);

  return (
    <ListRow
      media={<Avatar src={user.profileImgUrl} alt="" size="lg" />}
      title={user.nickname}
      actionTitle={isMe ? '내 프로필' : '프로필 보기'}
      onClick={() => router.push(`/profile/${user.id}`)}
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
