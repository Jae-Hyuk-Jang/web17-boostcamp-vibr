'use client';

import React from 'react';
import Image from 'next/image';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { NotiView } from './noti.types';
import { DEFAULT_IMAGES } from '@/constants';
import { coalesceImageSrc } from '@/utils';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';

function NotiItem({ noti, onClick, onMarkRead }: { noti: NotiView; onClick: (noti: NotiView) => void; onMarkRead: (noti: NotiView) => void }) {
  const router = useRouter();

  const containerBase = 'group/item relative flex justify-between items-center gap-4 p-3 rounded-xl transition-colors';

  // 읽음/안읽음 차이를 확실히
  const containerStyle = noti.isRead ? 'bg-gray-100/70 opacity-55 hover:opacity-100 hover:bg-gray-100' : 'bg-white hover:bg-gray-100';

  return (
    <div className={`${containerBase} ${containerStyle}`}>
      {/* 행 전체를 덮는 버튼. 이름과 읽음 버튼만 그 위에 둔다(버튼 안에 버튼을 넣을 수 없다) */}
      <button
        type="button"
        aria-label={`${noti.actorNickname} ${noti.messageBody}`}
        onClick={() => onClick(noti)}
        className="absolute inset-0 rounded-xl"
      />

      {/* unread 강조용 좌측 바 */}
      {!noti.isRead && <div className="absolute left-0 top-2 bottom-2 w-1 rounded-full bg-accent-cyan" />}

      {/* 사람은 동그란 프로필 사진, 플레이리스트 커버는 테두리 없는 정사각형 */}
      {noti.thumbnailShape === 'circle' ? (
        <Avatar src={noti.thumbnailUrl} alt="" size="lg" />
      ) : (
        <Image
          src={coalesceImageSrc(noti.thumbnailUrl, DEFAULT_IMAGES.ALBUM)}
          alt=""
          width={48}
          height={48}
          className="size-12 shrink-0 object-cover"
        />
      )}

      {/* 본문 */}
      <div className="flex-1 min-w-0 pt-0.5">
        <p className="text-sm text-primary leading-snug wrap-break-word">
          <button
            type="button"
            className="relative font-semibold text-primary hover:underline"
            onClick={() => router.push(`/profile/${noti.actorUserId}`)}
          >
            {noti.actorNickname}
          </button>{' '}
          {noti.messageBody}
        </p>

        <p className="text-[10px] text-gray-400 font-bold mt-1.5">{noti.createdAtText}</p>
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

type NotiItemProps = { noti: NotiView; onClick: (noti: NotiView) => void; onMarkRead: (noti: NotiView) => void };

export default React.memo(NotiItem, (prev: NotiItemProps, next: NotiItemProps) => {
  return (
    prev.noti.id === next.noti.id &&
    prev.noti.isRead === next.noti.isRead &&
    prev.noti.actorNickname === next.noti.actorNickname &&
    prev.noti.actorProfileImgUrl === next.noti.actorProfileImgUrl
  );
});
