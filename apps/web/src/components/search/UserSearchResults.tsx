'use client';

import { memo } from 'react';
import type { SearchUserDto } from '@repo/dto';
import UserItem from './UserItem';

type Props = {
  users: SearchUserDto[];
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

// React Compiler가 켜져 있어도 남기는 memo. 검색창에 글자를 칠 때마다 부모(SearchDrawerContent)가 다시 그리는데,
// 이 목록은 부모의 그리기 함수 안에서 만들어져 컴파일러가 캐시하지 못한다. 결과가 그대로면 항목을 다시 그리지 않는다
export default memo(UserSearchResults);
