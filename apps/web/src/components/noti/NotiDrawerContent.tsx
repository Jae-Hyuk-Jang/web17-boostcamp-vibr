'use client';

import { useMemo, useState } from 'react';
import { CheckCheck, Trash2 } from 'lucide-react';
import NotiItem from './NotiItem';
import { toNotiView } from './noti.mapper';
import { NotiView } from './noti.types';
import { MODAL_TYPES, useModalStore } from '@/stores';
import { useRouter } from 'next/navigation';
import useNotifications from '@/hooks/noti/useNotifications';
import ConfirmOverlay from '@/components/ui/ConfirmOverlay';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import StateMessage from '@/components/ui/StateMessage';

export default function NotiDrawerContent({ onNavigate }: { onNavigate?: () => void }) {
  const openModal = useModalStore((s) => s.openModal);
  const router = useRouter();

  const { notis: rawNotis, status: notiFetchStatus, errorMessage, readNoti, readAllNotis, deleteAllNotis } = useNotifications();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const notis = useMemo(() => {
    return rawNotis
      .map(toNotiView)
      .slice()
      .sort((a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime());
  }, [rawNotis]);

  const handleClickNoti = (noti: NotiView) => {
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

  const handleMarkRead = (noti: NotiView) => {
    if (!noti.isRead) readNoti(noti.id);
  };

  const renderBody = () => {
    if (notiFetchStatus === 'no-login') return <StateMessage title="로그인 후 확인해 주세요." />;
    if (notiFetchStatus === 'loading') return <LoadingSpinner label="알림을 불러오는 중..." />;
    if (notiFetchStatus === 'error') return <StateMessage title={errorMessage ?? '알림을 불러오지 못했습니다.'} />;
    if (notis.length === 0) return <StateMessage title="알림이 없습니다." />;
    return (
      <div className="space-y-4 p-2">
        {notis.map((noti) => (
          <NotiItem key={noti.id} noti={noti} onClick={handleClickNoti} onMarkRead={handleMarkRead} />
        ))}
      </div>
    );
  };

  const hasNotis = notis.length > 0;
  const hasUnread = notis.some((noti) => !noti.isRead);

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
      <div className="flex-1 overflow-y-auto custom-scrollbar p-2">{renderBody()}</div>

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
