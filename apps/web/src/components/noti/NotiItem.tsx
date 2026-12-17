'use client';

import { Check } from 'lucide-react';
import Link from 'next/link';
import type { NotiResponseDto } from '@repo/dto';
import { NotiRelatedType, NotiType } from '@repo/dto/values';
import AlbumCover from '@/ui/AlbumCover';
import Avatar from '@/ui/Avatar';
import Button from '@/ui/Button';
import { DEFAULT_IMAGES } from '@/constants';
import { formatRelativeTime } from '@/utils';

interface NotiItemProps {
  noti: NotiResponseDto;
  onClick: (noti: NotiResponseDto) => void;
  onMarkRead: (noti: NotiResponseDto) => void;
  /** 프로필로 이동할 때(드로어 닫기) */
  onNavigate?: () => void;
}

const toMessage = (type: NotiType) => {
  switch (type) {
    case NotiType.COMMENT:
      return '님이 회원님의 게시글에 댓글을 남겼습니다.';
    case NotiType.LIKE:
      return '님이 회원님의 게시글에 좋아요를 눌렀습니다.';
    case NotiType.FOLLOW:
      return '님이 회원님을 팔로우했습니다.';
    default:
      return '님의 알림이 도착했습니다.';
  }
};

/** 알림 한 줄. 서버가 준 알림을 그대로 받아, 문구·시각·썸네일은 그릴 때 만든다 */
export default function NotiItem({ noti, onClick, onMarkRead, onNavigate }: NotiItemProps) {
  const message = toMessage(noti.type);
  // 썸네일이 없으면 사람 알림은 기본 프로필, 게시글 알림은 기본 표지
  const thumbnailUrl = noti.thumbnailUrl?.trim() || (noti.relatedType === NotiRelatedType.USER ? DEFAULT_IMAGES.PROFILE : DEFAULT_IMAGES.POST);
  const containerBase = 'group/item relative flex justify-between items-center gap-4 p-3 rounded-xl transition-colors';

  // 읽음/안읽음 차이를 확실히
  const containerStyle = noti.isRead ? 'bg-gray-100/70 opacity-55 hover:opacity-100 hover:bg-gray-100' : 'bg-white hover:bg-gray-100';

  return (
    <div className={`${containerBase} ${containerStyle}`}>
      {/* 행 전체를 덮는 버튼. 이름과 읽음 버튼만 그 위에 둔다(버튼 안에 버튼을 넣을 수 없다) */}
      <button type="button" aria-label={`${noti.actor.nickname} ${message}`} onClick={() => onClick(noti)} className="absolute inset-0 rounded-xl" />

      {/* unread 강조용 좌측 바 */}
      {!noti.isRead && <div className="absolute left-0 top-2 bottom-2 w-1 rounded-full bg-accent-cyan" />}

      {/* 사람은 동그란 프로필 사진, 플레이리스트 커버는 테두리 없는 정사각형 */}
      {noti.thumbnailShape === 'circle' ? <Avatar src={thumbnailUrl} alt="" size="lg" /> : <AlbumCover src={thumbnailUrl} size="lg" />}

      {/* 본문 */}
      <div className="flex-1 min-w-0 pt-0.5">
        <p className="text-sm text-primary leading-snug wrap-break-word">
          {/* 프로필로 가는 링크(새 탭으로도 열린다). 앱 안에서 이동하면 알림 드로어를 닫는다 */}
          <Link href={`/profile/${noti.actor.id}`} onClick={onNavigate} className="relative font-semibold text-primary hover:underline">
            {noti.actor.nickname}
          </Link>{' '}
          {message}
        </p>

        <p className="text-[10px] text-gray-400 font-bold mt-1.5">{formatRelativeTime(noti.createdAt)}</p>
      </div>

      {/* 우측 unread 표시: 평소엔 점, 호버 시 읽음 버튼 */}
      {!noti.isRead && (
        <div className="relative shrink-0">
          <div className="w-3 h-3 bg-accent-cyan rounded-full group-focus-within/item:hidden group-hover/item:hidden" />
          <Button
            variant="secondary"
            size="sm"
            className="hidden group-focus-within/item:inline-flex group-hover/item:inline-flex"
            onClick={() => onMarkRead(noti)}
          >
            <Check />
            읽음
          </Button>
        </div>
      )}
    </div>
  );
}
