import { useState } from 'react';
import { Library, Pencil, Trash2 } from 'lucide-react';
import type { PlaylistBriefResDto } from '@repo/dto';

import ConfirmOverlay from '@/ui/ConfirmOverlay';
import Menu from '@/ui/Menu';
import { PlaylistCover, PlaylistTitleForm } from '@/components/playlist';
import { useDeletePlaylist } from '@/queries/playlist';
import { MODAL_TYPES, useModalStore } from '@/stores';

type Props = {
  playlist: PlaylistBriefResDto;
};

export default function PlaylistItem({ playlist }: Props) {
  const openModal = useModalStore((s) => s.openModal);
  const deletePlaylist = useDeletePlaylist();

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const [isEditingTitle, setIsEditingTitle] = useState(false);

  const handleOpenDetail = () => {
    openModal(MODAL_TYPES.PLAYLIST_DETAIL, { playlistId: playlist.id });
  };

  const handleConfirmDelete = () => {
    setIsConfirmOpen(false);
    // 성공하면 목록을 다시 받아 이 항목이 사라진다. 실패 알림은 공용 오류 처리가 띄운다
    deletePlaylist.mutate(playlist.id);
  };

  return (
    // 항목마다 쌓임 맥락을 따로 두고(isolate), 메뉴가 열린 항목만 다음 항목들 위로 올린다
    <div className="group relative isolate grid grid-cols-[auto_1fr_auto] items-center gap-4 bg-white border-2 border-primary rounded-xl p-4 hover:bg-gray-50 hover:shadow-[6px_6px_0px_0px_#00EBC7] hover:-translate-y-1 transition-all duration-200 has-[[aria-expanded=true]]:z-10">
      {/* 플리 첫 곡 앨범 커버 이미지 부분 */}
      <div className="relative w-12 md:w-16 aspect-square shrink-0">
        <div className="absolute top-0 right-0 w-full h-full bg-primary/20 transform rotate-6 transition-transform group-hover:rotate-12"></div>
        <div className="absolute top-0 right-0 w-full h-full bg-primary/10 transform rotate-3"></div>
        <PlaylistCover title={playlist.title} coverImageUrls={playlist.coverImageUrls} sizes="64px" className="absolute inset-0 z-10" />
      </div>

      {/* 플리 정보 */}
      <div className="min-w-0 overflow-hidden">
        {isEditingTitle ? (
          <PlaylistTitleForm playlistId={playlist.id} title={playlist.title} onClose={() => setIsEditingTitle(false)} className="sm:text-lg" />
        ) : (
          <h3 className="max-w-full sm:text-lg font-black text-primary truncate group-hover:text-accent-pink transition-colors">
            {/* 제목 버튼이 카드 전체를 덮어(::after) 어디를 눌러도 상세가 열린다. 더보기만 그 위에 둔다 */}
            <button
              type="button"
              onClick={handleOpenDetail}
              className="max-w-full truncate text-left cursor-pointer focus-visible:outline-none after:absolute after:inset-0 after:z-20 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-accent-cyan"
            >
              {playlist.title}
            </button>
          </h3>
        )}
        <p className="text-xs sm:text-sm font-bold text-gray-400 mt-1 flex items-center shrink-0">
          <Library className="w-4 h-4 mr-1" />
          {playlist.tracksCount}곡 저장됨
        </p>
      </div>

      <div className="relative z-30">
        <Menu
          label="더보기"
          items={[
            { label: '이름 변경', icon: Pencil, onSelect: () => setIsEditingTitle(true) },
            { label: '삭제', icon: Trash2, onSelect: () => setIsConfirmOpen(true), isDanger: true },
          ]}
        />
      </div>

      <ConfirmOverlay
        open={isConfirmOpen}
        title="플레이리스트를 삭제할까요?"
        confirmLabel="삭제"
        cancelLabel="취소"
        onCancel={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
