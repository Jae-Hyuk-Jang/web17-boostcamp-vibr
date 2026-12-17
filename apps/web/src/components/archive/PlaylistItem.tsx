import { useState } from 'react';
import { Library, Pencil, Trash2 } from 'lucide-react';
import type { PlaylistBriefResDto } from '@repo/dto';

import ConfirmOverlay from '@/components/ui/ConfirmOverlay';
import Menu from '@/components/ui/Menu';
import { PlaylistCover } from '@/components/playlist';
import { MAX_PLAYLIST_TITLE_LENGTH } from '@/constants';
import { useDeletePlaylist, useRenamePlaylist } from '@/queries/playlist';
import { MODAL_TYPES, useModalStore } from '@/stores';

type Props = {
  playlist: PlaylistBriefResDto;
};

export default function PlaylistItem({ playlist }: Props) {
  const openModal = useModalStore((s) => s.openModal);
  const renamePlaylist = useRenamePlaylist(playlist.id);
  const deletePlaylist = useDeletePlaylist();

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const isInvalidTitle = draftTitle.trim().length > MAX_PLAYLIST_TITLE_LENGTH;

  const handleOpenDetail = () => {
    openModal(MODAL_TYPES.PLAYLIST_DETAIL, { playlistId: playlist.id });
  };

  const handleStartRename = () => {
    setDraftTitle(playlist.title);
    setIsEditingTitle(true);
  };

  const handleCommitRename = () => {
    if (isInvalidTitle) return;

    const nextTitle = draftTitle.trim();
    if (!nextTitle || nextTitle === playlist.title) {
      setIsEditingTitle(false);
      return;
    }
    // 이름은 성공한 뒤에만 바뀌고, 실패하면 편집을 그대로 둬 다시 저장할 수 있다(실패 알림은 공용 오류 처리가 띄운다).
    // 저장 중에 Enter를 다시 누르거나 입력칸을 벗어나면 훅이 무시한다
    renamePlaylist(nextTitle, { onSuccess: () => setIsEditingTitle(false) });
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
          <>
            <input
              autoFocus
              className="w-full sm:text-lg font-black text-primary rounded-md border-2 border-primary px-2 py-1 focus:outline-none"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={handleCommitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCommitRename();
                if (e.key === 'Escape') setIsEditingTitle(false);
              }}
            />
            {isInvalidTitle && <span className="text-right my-2 text-xs text-error">제목은 최대 {MAX_PLAYLIST_TITLE_LENGTH}자까지 허용합니다.</span>}
          </>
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
          label="Playlist actions"
          items={[
            { label: '이름 변경', icon: Pencil, onSelect: handleStartRename },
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
