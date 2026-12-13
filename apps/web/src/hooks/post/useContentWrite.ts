'use client';

import { useEffect, useMemo, useState } from 'react';
import type { MusicResponseDto as Music } from '@repo/dto';

import { useMusicActions, type PlaylistDetail } from '@/hooks';
import { useCreatePost } from '@/queries/post';
import { DEFAULT_IMAGES } from '@/constants';
import { reorder } from '@/utils';

type Options = {
  /** 초기 선택 곡 */
  initialMusics?: Music[];

  onSuccess: () => void;
};

export type UseContentWriteResult = {
  selectedMusics: Music[];
  content: string;
  setContent: (v: string) => void;

  searchQuery: string;
  setSearchQuery: (v: string) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (v: boolean) => void;

  activeCover: string;
  isSubmitDisabled: boolean;

  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAddMusic: (music: Music) => Promise<void>;
  onAddPlaylist: (playlist: PlaylistDetail) => void;
  onRemoveMusic: (id: string) => void;
  onMoveMusic: (index: number, direction: 'up' | 'down') => void;

  onSubmit: () => void;
};

const isUuid = (id: string): boolean => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

const uniqById = (items: Music[]): Music[] => {
  const seen = new Set<string>();
  const out: Music[] = [];
  for (const m of items) {
    if (seen.has(m.id)) continue;
    seen.add(m.id);
    out.push(m);
  }
  return out;
};

const toInitialSelected = (initialMusics?: Music[]): Music[] => {
  if (!Array.isArray(initialMusics)) return [];
  return uniqById(initialMusics);
};

const toMusicPayload = (m: Music) => ({
  // NOTE: iTunes 검색 결과 id는 외부 trackId일 수 있으므로 UUID만 id로 전송
  id: isUuid(m.id) ? m.id : undefined,
  title: m.title,
  artistName: m.artistName,
  albumCoverUrl: m.albumCoverUrl,
  trackUri: m.trackUri,
  provider: m.provider,
  durationMs: m.durationMs,
});

export const useContentWrite = ({ initialMusics, onSuccess }: Options): UseContentWriteResult => {
  const { ensureMusicInDb } = useMusicActions();
  const createPostMutation = useCreatePost();

  const [selectedMusics, setSelectedMusics] = useState<Music[]>(() => toInitialSelected(initialMusics));
  const [content, setContent] = useState('');

  const [customCoverPreview, setCustomCoverPreview] = useState<string | null>(null);
  const [customCoverFile, setCustomCoverFile] = useState<File | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // 모달이 "다른 initialMusics"로 다시 열릴 수 있으므로, props 변화에 맞춰 초기화
  useEffect(() => {
    setSelectedMusics(toInitialSelected(initialMusics));
    setContent('');
    setSearchQuery('');
    setIsSearchOpen(false);

    setCustomCoverFile(null);
    setCustomCoverPreview(null);
  }, [initialMusics]);

  const activeCover = useMemo(
    () => customCoverPreview || selectedMusics[0]?.albumCoverUrl || DEFAULT_IMAGES.ALBUM,
    [customCoverPreview, selectedMusics],
  );

  // 등록 요청 중에는 다시 누를 수 없다(연달아 눌러 두 번 등록되지 않게)
  const isSubmitDisabled = selectedMusics.length === 0 || createPostMutation.isPending;

  // blob url revoke (메모리 누수 방지)
  useEffect(() => {
    return () => {
      if (customCoverPreview) URL.revokeObjectURL(customCoverPreview);
    };
  }, [customCoverPreview]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCustomCoverFile(file);

    const url = URL.createObjectURL(file);
    setCustomCoverPreview(url);

    // 같은 파일 다시 선택 가능하게
    e.target.value = '';
  };

  const closeSearch = () => {
    setSearchQuery('');
    setIsSearchOpen(false);
  };

  const onAddMusic = async (music: Music) => {
    const savedMusic = await ensureMusicInDb(music);
    // 등록하지 못했으면 검색을 그대로 둬, 같은 곡을 다시 고를 수 있게 한다
    if (!savedMusic) return;
    setSelectedMusics((prev) => {
      if (prev.some((m) => m.id === savedMusic.id)) return prev;
      return [...prev, savedMusic];
    });
    closeSearch();
  };

  const dedupePlaylistMusic = (prevList: Music[], newList: Music[]) => newList.filter((m) => !prevList.some((p) => p.id === m.id));

  const onAddPlaylist = (playlist: PlaylistDetail) => {
    setSelectedMusics((prev) => {
      const next = dedupePlaylistMusic(prev, playlist.musics);
      if (next.length === 0) return prev;
      return [...prev, ...next];
    });
    closeSearch();
  };

  const onRemoveMusic = (id: string) => {
    setSelectedMusics((prev) => prev.filter((m) => m.id !== id));
  };

  const onMoveMusic = (index: number, direction: 'up' | 'down') => {
    setSelectedMusics((prev) => reorder(prev, index, direction));
  };

  const onSubmit = () => {
    const trimmed = content.trim();

    const fd = new FormData();
    fd.append('content', trimmed);

    // 서버가 musics를 JSON string으로 받는 전제(CreatePostMultipartDto)
    fd.append('musics', JSON.stringify(selectedMusics.map(toMusicPayload)));

    if (customCoverFile) fd.append('coverImgUrl', customCoverFile);

    // 피드·프로필·보관함 갱신은 useCreatePost가 맡고, 갱신이 끝난 뒤 onSuccess(모달 닫기)가 불린다.
    // 실패하면 공용 오류 처리가 알리고, 모달과 입력은 그대로 둔다
    createPostMutation.mutate(fd, { onSuccess });
  };

  return {
    selectedMusics,
    content,
    setContent,

    searchQuery,
    setSearchQuery,
    isSearchOpen,
    setIsSearchOpen,

    activeCover,
    isSubmitDisabled,

    onFileChange,
    onAddMusic,
    onAddPlaylist,
    onRemoveMusic,
    onMoveMusic,

    onSubmit,
  };
};
