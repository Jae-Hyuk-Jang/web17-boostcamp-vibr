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
import styles from './NotiItem.module.css';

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
  return (
    <div className={styles.item} data-read={noti.isRead}>
      {/* 행 전체를 덮는 버튼. 이름과 읽음 버튼만 그 위에 둔다(버튼 안에 버튼을 넣을 수 없다) */}
      <button type="button" aria-label={`${noti.actor.nickname} ${message}`} onClick={() => onClick(noti)} className={styles.open} />

      {/* unread 강조용 좌측 바 */}
      {!noti.isRead && <div className={styles.unreadBar} />}

      {/* 사람은 동그란 프로필 사진, 플레이리스트 커버는 테두리 없는 정사각형 */}
      {noti.thumbnailShape === 'circle' ? <Avatar src={thumbnailUrl} alt="" size="lg" /> : <AlbumCover src={thumbnailUrl} size="lg" />}

      {/* 본문 */}
      <div className={styles.content}>
        <p className={styles.message}>
          {/* 프로필로 가는 링크(새 탭으로도 열린다). 앱 안에서 이동하면 알림 드로어를 닫는다 */}
          <Link href={`/profile/${noti.actor.id}`} onClick={onNavigate} className={styles.actor}>
            {noti.actor.nickname}
          </Link>{' '}
          {message}
        </p>

        <p className={styles.time}>{formatRelativeTime(noti.createdAt)}</p>
      </div>

      {/* 우측 unread 표시: 평소엔 점, 호버 시 읽음 버튼 */}
      {!noti.isRead && (
        <div className={styles.unread}>
          <div className={styles.dot} />
          <Button variant="secondary" size="sm" className={styles.markRead} onClick={() => onMarkRead(noti)}>
            <Check />
            읽음
          </Button>
        </div>
      )}
    </div>
  );
}
