'use client';

import { useState } from 'react';
import { CheckCheck, Trash2 } from 'lucide-react';
import NotiItem from './NotiItem';
import type { NotiResponseDto } from '@repo/dto';
import { MODAL_TYPES, useModalStore } from '@/stores';
import { useRouter } from 'next/navigation';
import { useAuthMe } from '@/hooks/useAuthMe';
import { useDeleteAllNotis, useNotiList, useReadAllNotis, useReadNoti } from '@/queries/noti';
import ConfirmOverlay from '@/ui/ConfirmOverlay';
import Button from '@/ui/Button';
import LoadingSpinner from '@/ui/LoadingSpinner';
import StateMessage from '@/ui/StateMessage';

export default function NotiDrawerContent({ onNavigate }: { onNavigate?: () => void }) {
  const openModal = useModalStore((s) => s.openModal);
  const router = useRouter();

  const { isAuthenticated } = useAuthMe();
  const { data: rawNotis, isError } = useNotiList();
  const { mutate: readNoti } = useReadNoti();
  const { mutate: readAllNotis } = useReadAllNotis();
  const { mutate: deleteAllNotis } = useDeleteAllNotis();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const notis = rawNotis && [...rawNotis].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const handleClickNoti = (noti: NotiResponseDto) => {
    if (!noti.isRead) {
      readNoti(noti.id);
    }

    if (noti.relatedType === 'user') {
      onNavigate?.();
      router.push(`/profile/${noti.relatedId}`);
      return;
    }

    openModal(MODAL_TYPES.POST_DETAIL, { postId: noti.relatedId });
  };

  const handleMarkRead = (noti: NotiResponseDto) => {
    if (!noti.isRead) readNoti(noti.id);
  };

  const renderBody = () => {
    if (!isAuthenticated) return <StateMessage title="로그인 후 확인해 주세요." />;
    // 받은 목록이 있으면 폴링 한 번이 실패해도 그대로 보여 준다(다음 폴링이 다시 받는다)
    if (!notis) return isError ? <StateMessage title="알림을 불러오지 못했습니다." /> : <LoadingSpinner label="알림을 불러오는 중..." />;
    if (notis.length === 0) return <StateMessage title="알림이 없습니다." />;
    return (
      <div className="space-y-4 p-2">
        {notis.map((noti) => (
          <NotiItem key={noti.id} noti={noti} onClick={handleClickNoti} onMarkRead={handleMarkRead} onNavigate={onNavigate} />
        ))}
      </div>
    );
  };

  const hasNotis = Boolean(notis?.length);
  const hasUnread = Boolean(notis?.some((noti) => !noti.isRead));

  return (
    <div className="flex flex-col h-full">
      {hasNotis && (
        <div className="flex justify-end gap-4 px-3 py-2">
          <Button size="sm" onClick={() => readAllNotis()} disabled={!hasUnread}>
            <CheckCheck />
            모두 읽음
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setIsConfirmOpen(true)}>
            <Trash2 />
            모두 삭제
          </Button>
        </div>
      )}
      <div className="flex-1 overflow-y-auto p-2">{renderBody()}</div>

      <ConfirmOverlay
        open={isConfirmOpen}
        title="알림을 모두 삭제할까요?"
        confirmLabel="삭제"
        cancelLabel="취소"
        onCancel={() => setIsConfirmOpen(false)}
        onConfirm={() => {
          setIsConfirmOpen(false);
          deleteAllNotis();
        }}
      />
    </div>
  );
}
