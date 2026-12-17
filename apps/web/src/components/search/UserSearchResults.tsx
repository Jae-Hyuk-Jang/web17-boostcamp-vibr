'use client';

import { memo } from 'react';
import type { SearchUsersResDto } from '@repo/dto';
import UserItem from './UserItem';

type Props = {
  users: SearchUsersResDto['users'];
  meId: string | null;
  isAuthenticated: boolean;
};

function UserSearchResults({ users, meId, isAuthenticated }: Props) {
  return (
    <ul className="space-y-1">
      {users.map((u) => (
        <UserItem key={u.id} user={u} isMe={u.id === meId} disabledFollow={!isAuthenticated} />
      ))}
    </ul>
  );
}

export default memo(UserSearchResults);
