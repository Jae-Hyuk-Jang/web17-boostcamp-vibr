'use client';

import { memo } from 'react';
import type { SearchUsersResDto } from '@repo/dto';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import UserItem from './UserItem';

type SearchUser = SearchUsersResDto['users'][number];

type Props = {
  users: SearchUser[];
  hasNext: boolean;
  isLoadingMore: boolean;
  loadMoreRef: (node?: Element | null) => void;

  meId: string | null;
  isAuthenticated: boolean;
};

function UserSearchResults({ users, hasNext, isLoadingMore, loadMoreRef, meId, isAuthenticated }: Props) {
  return (
    <div className="space-y-1">
      {users.map((u) => (
        <UserItem key={u.id} user={u} isMe={u.id === meId} disabledFollow={!isAuthenticated} />
      ))}

      {hasNext ? <div ref={loadMoreRef} /> : null}

      {isLoadingMore ? (
        <div className="py-4">
          <LoadingSpinner />
        </div>
      ) : null}
    </div>
  );
}

export default memo(UserSearchResults);
