'use client';

import { useCallback, useState } from 'react';
import Button from '@/components/ui/Button';
import { useToggleFollow } from '@/queries/follow';

interface ProfileActionButtonProps {
  loggedInUserId: string | null;
  profileUserId: string;
  isFollowing: boolean;
  renderIn: 'page' | 'modal';
}

export default function ProfileActionButton({ loggedInUserId, profileUserId, isFollowing, renderIn = 'page' }: ProfileActionButtonProps) {
  // ⚠️ 리캡 기능 구현 이후 삭제 예정 - '준비중' 안내 임시 처리
  const [isShowingRecapHint, setIsShowingRecapHint] = useState(false);
  const handleRecapClick = useCallback(() => {
    setIsShowingRecapHint(true);
    setTimeout(() => setIsShowingRecapHint(false), 1800);
  }, []);

  const isLoggedIn = !!loggedInUserId;
  const isMyProfile = loggedInUserId === profileUserId;

  const BUTTON_TEXT = isFollowing ? '팔로잉' : '팔로우';
  const size = renderIn === 'page' ? 'md' : 'sm';

  // 팔로우 여부와 팔로워·팔로잉 수는 훅이 캐시에서 고친다. 이 버튼은 넘겨받은 값을 보여 주기만 한다
  const { toggleFollow, isPending: isLoading } = useToggleFollow(profileUserId);
  const handleFollowAction = () => {
    toggleFollow(isFollowing);
  };

  // 내 프로필이면 -> 프로필 페이지에서는 리캡 생성 버튼, 모달에서는 버튼 필요 x
  if (isMyProfile) {
    return renderIn === 'modal' ? null : (
      <div className="relative">
        {/* ⚠️ 리캡 기능 구현 이후 삭제 예정 - 클릭 시 '준비중' 둥실 안내 */}
        {isShowingRecapHint && (
          // 바깥: 가로 중앙 정렬 / 안쪽: 위로 둥실 떠오르며 페이드아웃 (transform 충돌 방지)
          <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1">
            <span className="block whitespace-nowrap text-sm font-bold text-primary animate-float-up">🚧 준비중!</span>
          </span>
        )}
        <Button
          variant="secondary"
          onClick={handleRecapClick} // ⚠️ 리캡 기능 구현 이후 실제 리캡 생성 핸들러로 교체
          title="프로필 리캡 생성"
        >
          Recap
        </Button>
      </div>
    );
  }

  // isFollowing === true -> [팔로잉] 버튼, 누르면 팔로우 취소 요청
  if (isFollowing) {
    return (
      <Button variant="secondary" size={size} onClick={handleFollowAction} title="팔로우 취소" disabled={!isLoggedIn} isLoading={isLoading}>
        {BUTTON_TEXT}
      </Button>
    );
  }

  // isFollowing === false -> [팔로우] 버튼, 누르면 팔로우 요청
  return (
    <Button size={size} onClick={handleFollowAction} title="팔로우" disabled={!isLoggedIn} isLoading={isLoading}>
      {BUTTON_TEXT}
    </Button>
  );
}
