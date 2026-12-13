'use client';

import { PlaylistItem } from './PlaylistItems';
import ArchiveViewHeader from './ArchiveViewHeader';
import { useDeletePlaylist, usePlaylists, useRenamePlaylist } from '@/queries/playlist';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';

export default function ArchiveView() {
  const { data: playlists = [], isError, error } = usePlaylists();
  const renamePlaylist = useRenamePlaylist();
  const deletePlaylistMutation = useDeletePlaylist();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    if (!isError) return;
    toast.error('플레이리스트 목록을 불러오지 못했습니다.');
    console.error(error);
  }, [isError, error]);

  // 실패 알림은 공용 오류 처리가 띄우므로 여기서는 결과를 기다리기만 한다(실패해도 편집 모드는 닫힌다, 기존 동작)
  const handleRename = async (id: string, title: string) => {
    await renamePlaylist.mutateAsync({ playlistId: id, title }).catch(() => undefined);
  };

  const handleDelete = async (id: string) => {
    await deletePlaylistMutation.mutateAsync(id).catch(() => undefined);
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      {/* 페이지 헤더 */}
      <ArchiveViewHeader />

      {/* 플리 목록 */}
      <div className="w-full flex flex-col space-y-4">
        {/* 사용자의 플리 목록 */}
        {playlists.map((p) => (
          <PlaylistItem
            key={p.id}
            id={p.id}
            title={p.title}
            tracksCount={p.tracksCount}
            firstAlbumCoverUrl={p.firstAlbumCoverUrl}
            coverImageUrls={p.coverImageUrls}
            visibility={p.visibility}
            openMenuId={openMenuId}
            setOpenMenuId={setOpenMenuId}
            onRename={handleRename}
            onDelete={handleDelete}
          />
        ))}
      </div>
    </div>
  );
}
