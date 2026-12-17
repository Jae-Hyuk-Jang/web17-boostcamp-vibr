'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import Image from 'next/image';
import { Image as ImageIcon, Music as MusicIcon } from 'lucide-react';
import { toast } from 'react-toastify';
import type { MusicResponseDto as Music } from '@repo/dto';

import { MusicPicker } from '@/components/search';
import { DEFAULT_IMAGES } from '@/constants';
import { useCreatePost } from '@/queries/post';
import { MODAL_TYPES, useModalProps, useModalStore } from '@/stores';
import Button from '@/ui/Button';
import ListRow from '@/ui/ListRow';
import ListRowControls from '@/ui/ListRowControls';
import ModalShell from '@/ui/ModalShell';
import StateMessage from '@/ui/StateMessage';
import { moveItem, uniqueById } from '@/utils';

const isUuid = (id: string): boolean => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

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

export default function ContentWriteModal() {
  const modalProps = useModalProps(MODAL_TYPES.WRITE);

  // 열려 있는 동안 다른 곡으로 다시 열리면(openModal이 새 값을 넘기면) 폼을 처음부터 다시 만든다.
  // 모바일에서는 풀 플레이어가 모달을 가린 채 남아 있어, 다른 곡에서 글쓰기를 또 누를 수 있다
  const [opened, setOpened] = useState({ modalProps, count: 0 });
  if (opened.modalProps !== modalProps) setOpened({ modalProps, count: opened.count + 1 });

  return <ContentWriteForm key={opened.count} initialMusics={modalProps?.initialMusics} />;
}

/**
 * 고른 곡과 표지 파일은 목록·표지·검색·등록이 함께 쓰므로 여기에 두고 props로 넘긴다.
 * 검색어와 검색창 열림은 MusicPicker가, 표지 미리보기는 CoverImgUploader가 가진다.
 */
function ContentWriteForm({ initialMusics = [] }: { initialMusics?: Music[] }) {
  const closeModal = useModalStore((s) => s.closeModal);
  const createPost = useCreatePost();

  const [selectedMusics, setSelectedMusics] = useState<Music[]>(() => uniqueById(initialMusics));
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [content, setContent] = useState('');

  // 등록 요청 중에는 다시 누를 수 없다(연달아 눌러 두 번 등록되지 않게)
  const isSubmitDisabled = selectedMusics.length === 0 || createPost.isPending;

  // 이미 고른 곡은 자리를 지키고, 아직 없는 곡만 뒤에 붙는다
  const handleAddMusics = (musics: Music[]) => setSelectedMusics((prev) => uniqueById([...prev, ...musics]));
  const handleRemoveMusic = (id: string) => setSelectedMusics((prev) => prev.filter((m) => m.id !== id));
  const handleMoveMusic = (from: number, to: number) => setSelectedMusics((prev) => moveItem(prev, from, to));

  const handleSubmit = () => {
    const fd = new FormData();
    fd.append('content', content.trim());
    // 서버가 musics를 JSON string으로 받는 전제(CreatePostMultipartDto)
    fd.append('musics', JSON.stringify(selectedMusics.map(toMusicPayload)));
    if (coverFile) fd.append('coverImgUrl', coverFile);

    // 피드·프로필·보관함 갱신은 useCreatePost가 맡고, 갱신이 끝난 뒤 닫는다.
    // 실패하면 공용 오류 처리가 알리고, 모달과 입력은 그대로 둔다
    createPost.mutate(fd, {
      onSuccess: () => {
        toast.success('새 글이 등록되었습니다.');
        closeModal();
      },
    });
  };

  return (
    <ModalShell onClose={closeModal} closeOnBackdrop={false} title="새 게시물 만들기" size="lg">
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar flex flex-col">
        <div className="flex flex-col md:flex-row gap-6 mb-8">
          <CoverImgUploader fallbackCover={selectedMusics[0]?.albumCoverUrl || DEFAULT_IMAGES.ALBUM} onSelectFile={setCoverFile} />
          <SelectedMusicList musics={selectedMusics} onRemove={handleRemoveMusic} onMove={handleMoveMusic} />
        </div>

        <MusicPicker onAddMusics={handleAddMusics} />

        <div className="mb-2">
          <label htmlFor="postContent" className="text-sm font-bold text-gray-1 mb-2 block">
            내용
          </label>
          <textarea
            id="postContent"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="이 음악에 대한 이야기를 들려주세요..."
            className="w-full h-32 p-4 rounded-xl border-2 border-primary text-primary bg-white focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:bg-gray-4/30 resize-none font-medium custom-scrollbar placeholder:text-gray-2 transition-colors"
          />
        </div>
      </div>

      <div className="p-6 border-t-2 border-primary bg-white shrink-0 flex items-center flex-row-reverse">
        <Button disabled={isSubmitDisabled} onClick={handleSubmit}>
          등록
        </Button>
      </div>
    </ModalShell>
  );
}

type CoverImgUploaderProps = {
  /** 고른 파일이 없을 때 보여 줄 표지 */
  fallbackCover: string;
  onSelectFile: (file: File) => void;
};

function CoverImgUploader({ fallbackCover, onSelectFile }: CoverImgUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const currentCover = previewUrl ?? fallbackCover;

  // 미리보기 blob URL은 바뀌거나 화면에서 사라질 때 해제한다(메모리 누수 방지)
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    onSelectFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    // 같은 파일 다시 선택 가능하게
    e.target.value = '';
  };

  return (
    <div className="w-full md:w-1/3 shrink-0">
      <div
        className="group relative w-full aspect-square rounded-xl border-2 border-primary overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all bg-gray-4"
        onClick={() => fileInputRef.current?.click()}
      >
        {/* currentCover는 URL.createObjectURL(file)의 blob: URL일 수 있어 next/image의
            기본 로더가 지원하지 않음 — 로컬 파일 미리보기이므로 img 유지 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={currentCover} alt="Cover" className="w-full h-full object-cover" />

        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white">
          <ImageIcon className="w-8 h-8 mb-2" />
          <span className="text-xs font-bold">이미지 변경</span>
        </div>

        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
      </div>
    </div>
  );
}

type SelectedMusicListProps = {
  musics: Music[];
  onRemove: (id: string) => void;
  onMove: (from: number, to: number) => void;
};

function SelectedMusicList({ musics, onRemove, onMove }: SelectedMusicListProps) {
  return (
    <div className="flex-1 min-w-0 flex flex-col">
      <p className="text-sm font-bold text-gray-1 mb-2">
        선택된 음악 <span className="text-accent-cyan">*</span> ({musics.length})
      </p>

      <div className="h-37.5 overflow-y-auto rounded-xl border-2 border-primary/20 bg-gray-4/50 p-2 custom-scrollbar">
        {musics.length === 0 ? (
          <StateMessage icon={MusicIcon} title="검색 또는 내 보관함에서 추가해주세요" size="sm" />
        ) : (
          <ul className="space-y-2">
            {musics.map((music, idx) => (
              <ListRow
                key={music.id}
                className="border border-primary/10 bg-white shadow-sm"
                media={<Image src={music.albumCoverUrl} alt="" width={40} height={40} className="size-10 shrink-0 object-cover" />}
                title={music.title}
                subtitle={music.artistName}
                after={
                  <ListRowControls index={idx} count={musics.length} onMove={onMove} onRemove={() => onRemove(music.id)} removeLabel="곡 빼기" />
                }
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
