'use client';

import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import type { MusicRequestDto as UnsavedMusic, MusicResponseDto as SavedMusic, GetPlaylistDetailResDto } from '@repo/dto';

import { useModalStore, usePlayerStore } from '@/stores';
import { useAddPlaylistMusics, useDeletePlaylist, usePlaylistDetail, useRenamePlaylist, useUpdatePlaylistMusics } from '@/queries/playlist';
import { MAX_PLAYLIST_TITLE_LENGTH } from '@/constants';
import { reorder } from '@/utils';

export interface UsePlaylistDetailModalResult {
  playlist: GetPlaylistDetailResDto | undefined;
  songs: SavedMusic[];

  closeModal: () => void;
  onPlayTotalSongs: () => void;

  titleEditing: {
    isEditing: boolean;
    draftTitle: string;
    isInvalid: boolean;
    handleStartRename: () => void;
    handleChangeTitle: (v: string) => void;
    handleCommitRename: () => void;
    handleCancelRename: () => void;
  };

  selection: {
    selectedIds: Set<string>;
    toggle: (songId: string) => void;
    deleteSelected: () => void;
  };

  search: {
    query: string;
    handleQueryChange: (v: string) => void;
    handleAddSong: (song: UnsavedMusic) => void;
  };

  confirmDelete: {
    isOpen: boolean;
    handleRequestDelete: () => void;
    handleCancelDelete: () => void;
    handleConfirmDelete: () => void;
  };

  moveSong: (index: number, direction: 'up' | 'down') => void;
  moveSongTo: (from: number, to: number) => void;
}

/**
 * PlaylistDetailModal의 오케스트레이션 훅 — 데이터 조회와 UI 로컬 state를 한데 모은다.
 * 플레이리스트를 읽고 바꾸는 일(캐시 갱신, 실패 알림 포함)은 queries/playlist.ts의 훅이 맡고,
 * 여기서는 편집 모드·선택·삭제 확인 같은 화면 상태만 다룬다(playlist-detail-orchestration #281).
 */
export function usePlaylistDetailModal(playlistId: string): UsePlaylistDetailModalResult {
  const closeModal = useModalStore((s) => s.closeModal);

  const playAll = usePlayerStore((s) => s.playAll);
  const updateMusics = useUpdatePlaylistMusics();
  const addMusics = useAddPlaylistMusics();
  const renamePlaylist = useRenamePlaylist();
  const deletePlaylistMutation = useDeletePlaylist();

  // usePlaylistRecommendations(#194)와 캐시를 공유하는 조회 경로. usePostDetail과 동일하게 캐시(data)가
  // 렌더링의 유일한 소스다 — 로컬 state로 별도 보관하지 않는다(playlist-detail-state-consolidation #272).
  const { data: playlist, isError: isPlaylistDetailError } = usePlaylistDetail(playlistId);
  const songs = playlist?.musics ?? [];

  const [selectedSongIds, setSelectedSongIds] = useState<Set<string>>(new Set());
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const [isInvalidTitle, setIsInvalidTitle] = useState(false);
  const [musicQuery, setMusicQuery] = useState('');

  useEffect(() => {
    if (isPlaylistDetailError) {
      toast.error('플레이리스트 정보를 불러오지 못했습니다.');
    }
  }, [isPlaylistDetailError]);

  const onPlayTotalSongs = () => {
    playAll(songs);
  };

  const toggleSelectSong = (songId: string) => {
    const newSelected = new Set(selectedSongIds);
    if (selectedSongIds.has(songId)) newSelected.delete(songId);
    else newSelected.add(songId);

    setSelectedSongIds(newSelected);
  };

  // 곡 순서 변경·곡 삭제는 화면에 바로 반영되고, 실패해도 되돌리지 않는다(사용자 확인, useUpdatePlaylistMusics)
  const requestChangeOrder = (nextSongs: SavedMusic[]) => {
    updateMusics.mutate({ playlistId, musics: nextSongs });
  };

  const deleteSelectedSongs = () => {
    const nextSongs = songs.filter((s) => !selectedSongIds.has(s.id));
    setSelectedSongIds(new Set());
    requestChangeOrder(nextSongs);
  };

  const moveSong = (index: number, direction: 'up' | 'down') => {
    const nextSongs = reorder(songs, index, direction);
    requestChangeOrder(nextSongs);
  };

  const moveSongTo = (from: number, to: number) => {
    if (from === to) return;
    if (from < 0 || from >= songs.length) return;
    if (to < 0 || to >= songs.length) return;

    const nextSongs = [...songs];
    const [item] = nextSongs.splice(from, 1);
    if (!item) return;
    nextSongs.splice(to, 0, item);

    requestChangeOrder(nextSongs);
  };

  // 곡 추가는 서버가 저장한 곡(id 포함)을 받은 뒤에만 반영된다(useAddPlaylistMusics)
  const handleAddSong = (song: UnsavedMusic) => {
    addMusics.mutate({ playlistId, musics: [song] });
  };

  const startRename = () => {
    if (!playlist) return;
    setDraftTitle(playlist.title);
    setIsEditingTitle(true);
  };

  const validateRename = (title: string) => {
    return title.trim().length <= MAX_PLAYLIST_TITLE_LENGTH;
  };

  const commitRename = () => {
    if (!playlist) return;
    if (isInvalidTitle) return;

    const nextTitle = draftTitle.trim();
    if (!nextTitle || nextTitle === playlist.title) {
      setIsEditingTitle(false);
      setDraftTitle(playlist.title);
      return;
    }
    // 이름은 성공한 뒤에만 바뀌고, 실패하면 편집 모드를 유지한다
    renamePlaylist.mutate({ playlistId, title: nextTitle }, { onSuccess: () => setIsEditingTitle(false) });
  };

  const cancelRename = () => {
    if (playlist) setDraftTitle(playlist.title);
    setIsEditingTitle(false);
    setIsInvalidTitle(false);
  };

  const requestDeletePlaylist = () => {
    setIsConfirmOpen(true);
  };

  useEffect(() => {
    const isInValid = !validateRename(draftTitle);
    if (isInvalidTitle !== isInValid) setIsInvalidTitle(isInValid);
  }, [draftTitle, isInvalidTitle]);

  return {
    playlist,
    songs,

    closeModal,
    onPlayTotalSongs,

    titleEditing: {
      isEditing: isEditingTitle,
      draftTitle,
      isInvalid: isInvalidTitle,
      handleStartRename: startRename,
      handleChangeTitle: setDraftTitle,
      handleCommitRename: commitRename,
      handleCancelRename: cancelRename,
    },

    selection: {
      selectedIds: selectedSongIds,
      toggle: toggleSelectSong,
      deleteSelected: deleteSelectedSongs,
    },

    search: {
      query: musicQuery,
      handleQueryChange: setMusicQuery,
      handleAddSong,
    },

    confirmDelete: {
      isOpen: isConfirmOpen,
      handleRequestDelete: requestDeletePlaylist,
      handleCancelDelete: () => setIsConfirmOpen(false),
      handleConfirmDelete: () => {
        setIsConfirmOpen(false);
        // 삭제가 성공한 뒤에만 닫는다. 지운 플레이리스트의 상세 캐시는 지우지도 다시 받지도 않는다
        // (곧바로 다시 받으면 "불러오지 못했습니다"가 잠깐 보이는 레이스가 있었다, #193)
        deletePlaylistMutation.mutate(playlistId, { onSuccess: () => closeModal() });
      },
    },

    moveSong,
    moveSongTo,
  };
}
