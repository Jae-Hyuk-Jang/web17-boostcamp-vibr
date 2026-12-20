'use client';

import { useState } from 'react';
import { Library, Pencil, Plus, Trash2 } from 'lucide-react';
import type { PlaylistBriefResDto } from '@repo/dto';

import { LoginRequestScreen } from '@/components/layout';
import { PlaylistCover, PlaylistTitleForm } from '@/components/playlist';
import { useAuthMe } from '@/hooks/useAuthMe';
import { useCreatePlaylist, useDeletePlaylist, usePlaylists } from '@/queries/playlist';
import { MODAL_TYPES, useModalStore } from '@/stores';
import Button from '@/ui/Button';
import ConfirmOverlay from '@/ui/ConfirmOverlay';
import LoadingSpinner from '@/ui/LoadingSpinner';
import Menu from '@/ui/Menu';
import StateMessage from '@/ui/StateMessage';
import styles from './ArchiveView.module.css';

export default function ArchiveView() {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuthMe();
  // 내 플레이리스트라 로그인한 것을 확인한 뒤에 받는다
  const { data: playlists, isPending, isError, refetch } = usePlaylists(isAuthenticated);

  if (!isAuthLoading && !isAuthenticated) return <LoginRequestScreen />;

  return (
    <div className={styles.page}>
      <ArchiveViewHeader />

      {/* 받지 못하면 알리고 다시 시도하게 한다. 이미 받은 목록이 있으면 그대로 둔다 */}
      {isError && <StateMessage size="lg" title="플레이리스트를 불러오지 못했습니다." onRetry={() => void refetch()} />}

      {isPending && <LoadingSpinner hStyle={styles.loading} label="플레이리스트를 불러오는 중..." />}

      {playlists?.length === 0 && (
        <StateMessage size="lg" title="아직 플레이리스트가 없어요." description="플레이리스트 추가 버튼으로 첫 플레이리스트를 만들어 보세요." />
      )}

      {playlists && playlists.length > 0 && (
        <ul className={styles.list}>
          {playlists.map((playlist) => (
            <PlaylistItem key={playlist.id} playlist={playlist} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ArchiveViewHeader() {
  const createPlaylist = useCreatePlaylist();

  // 실패 알림은 공용 오류 처리가 띄운다
  const handleCreatePlaylist = () => {
    createPlaylist.mutate();
  };

  return (
    <div className={styles.header}>
      <div>
        <h1 className={styles.title}>My Archive</h1>
        <p className={styles.subtitle}>나만의 플레이리스트를 관리하세요</p>
      </div>

      <Button className={styles.addButton} onClick={handleCreatePlaylist} isLoading={createPlaylist.isPending}>
        <Plus />
        플레이리스트 추가
      </Button>
    </div>
  );
}

function PlaylistItem({ playlist }: { playlist: PlaylistBriefResDto }) {
  const openModal = useModalStore((s) => s.openModal);
  const deletePlaylist = useDeletePlaylist();

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const handleOpenDetail = () => {
    openModal(MODAL_TYPES.PLAYLIST_DETAIL, { playlistId: playlist.id });
  };

  const handleConfirmDelete = () => {
    setIsConfirmOpen(false);
    // 성공하면 목록을 다시 받아 이 항목이 사라진다. 실패 알림은 공용 오류 처리가 띄운다
    deletePlaylist.mutate(playlist.id);
  };

  return (
    <li className={styles.item}>
      <StackedCover playlist={playlist} />

      <div className={styles.info}>
        {isEditingTitle ? (
          <PlaylistTitleForm playlistId={playlist.id} title={playlist.title} onClose={() => setIsEditingTitle(false)} className={styles.titleInput} />
        ) : (
          <h3 className={styles.itemTitle}>
            <button type="button" onClick={handleOpenDetail} className={styles.openButton}>
              {playlist.title}
            </button>
          </h3>
        )}
        <p className={styles.count}>
          <Library className={styles.countIcon} />
          {playlist.tracksCount}곡 저장됨
        </p>
      </div>

      <div className={styles.menu}>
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
        onCancel={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </li>
  );
}

/** 표지 뒤에 기운 판 두 장을 겹친다. 표지는 두 판보다 뒤에 그려져 위에 보인다 */
function StackedCover({ playlist }: { playlist: PlaylistBriefResDto }) {
  return (
    <div className={styles.cover}>
      <div className={styles.coverBack} />
      <div className={styles.coverMiddle} />
      <PlaylistCover title={playlist.title} coverImageUrls={playlist.coverImageUrls} sizes="64px" />
    </div>
  );
}
