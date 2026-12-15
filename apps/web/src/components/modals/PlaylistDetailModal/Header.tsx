import { useState } from 'react';
import { MAX_PLAYLIST_TITLE_LENGTH, DEFAULT_IMAGES } from '@/constants';
import { Check, Pencil, Play, X } from 'lucide-react';
import Image from 'next/image';
import Button from '@/components/ui/Button';
import { usePlaylistDetail, useRenamePlaylist } from '@/queries/playlist';
import { usePlayerStore } from '@/stores';

type Props = {
  playlistId: string;
};

export function Header({ playlistId }: Props) {
  const playAll = usePlayerStore((s) => s.playAll);
  const { data: playlist } = usePlaylistDetail(playlistId);
  const renamePlaylist = useRenamePlaylist(playlistId);

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');

  const title = playlist?.title ?? '';
  const songs = playlist?.musics ?? [];
  const tracksCount = songs.length;
  const coverImgUrl = songs[0]?.albumCoverUrl || DEFAULT_IMAGES.ALBUM;
  const isInvalidTitle = draftTitle.trim().length > MAX_PLAYLIST_TITLE_LENGTH;

  const handleStartRename = () => {
    setDraftTitle(title);
    setIsEditingTitle(true);
  };

  const handleCommitRename = () => {
    if (isInvalidTitle) return;

    const nextTitle = draftTitle.trim();
    if (!nextTitle || nextTitle === title) {
      setIsEditingTitle(false);
      return;
    }
    // 이름은 성공한 뒤에만 바뀌고, 실패하면 편집 모드를 유지한다
    renamePlaylist(nextTitle, { onSuccess: () => setIsEditingTitle(false) });
  };

  const handleCancelRename = () => {
    setIsEditingTitle(false);
  };

  return (
    <div className="relative bg-grayish border-b-2 border-primary p-6">
      <div className="flex items-center space-x-6">
        {/* Cover */}
        <div className="relative w-28 h-28 shrink-0">
          <div className="absolute inset-0 bg-primary translate-x-1 translate-y-1"></div>
          <Image src={coverImgUrl} alt={title} fill className="object-cover z-10" />
          <div className="absolute -bottom-2 -right-2 z-20 bg-accent-pink text-white text-xs font-bold px-2 py-0.5 rounded-full border border-primary">
            {tracksCount}곡
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            {isEditingTitle ? (
              <div className="flex items-center gap-2 w-full">
                <div>
                  <input
                    autoFocus
                    className="w-full text-2xl font-black text-primary rounded-md border-2 border-primary px-2 py-1 focus:outline-none"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleCommitRename();
                      }
                      if (e.key === 'Escape') {
                        handleCancelRename();
                      }
                    }}
                  />
                  {isInvalidTitle && (
                    <span className="text-right my-2 text-xs text-error">제목은 최대 {MAX_PLAYLIST_TITLE_LENGTH}자까지 허용합니다.</span>
                  )}
                </div>

                <Button
                  variant="secondary"
                  size="icon"
                  className="rounded-md p-1 hover:bg-gray-50"
                  onClick={handleCommitRename}
                  aria-label="Confirm rename"
                >
                  <Check className="w-4 h-4" />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  className="rounded-md p-1 hover:bg-gray-50"
                  onClick={handleCancelRename}
                  aria-label="Cancel rename"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <>
                <h2 className="text-2xl font-black text-primary leading-tight">{title}</h2>
                {/* 삭제는 보관함 목록의 메뉴에서만 한다. 모달 위에 확인창을 또 띄우지 않으려는 것(모달은 한 번에 하나) */}
                <Button
                  variant="secondary"
                  size="icon"
                  className="rounded-md p-1 hover:bg-gray-50"
                  onClick={handleStartRename}
                  aria-label="Edit title"
                >
                  <Pencil className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
          <p className="text-sm font-bold text-gray-500 mb-3">Created by Me</p>

          <div className="flex items-center space-x-2">
            <Button
              className="flex-1 rounded-lg border-transparent px-4 py-1.5 text-sm shadow-sm hover:border-black hover:bg-secondary hover:shadow-md"
              onClick={() => tracksCount > 0 && playAll(songs)}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>재생</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
