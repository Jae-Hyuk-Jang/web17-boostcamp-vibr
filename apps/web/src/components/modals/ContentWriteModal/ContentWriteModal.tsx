import { useState } from 'react';
import { toast } from 'react-toastify';
import type { MusicResponseDto as Music } from '@repo/dto';

import ModalShell from '@/components/ui/ModalShell';
import ModalPanel from '@/components/ui/ModalPanel';
import ModalCloseButton from '@/components/ui/ModalCloseButton';
import Button from '@/components/ui/Button';
import { DEFAULT_IMAGES } from '@/constants';
import { useCreatePost } from '@/queries/post';
import { MODAL_TYPES, useModalProps, useModalStore } from '@/stores';
import { reorder } from '@/utils';
import { CoverImgUploader } from './partials/CoverImgUploader';
import { MusicSearch } from './partials/MusicSearch';
import { SelectedMusicList } from './partials/SelectedMusicList';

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

/** 아직 없는 곡만 순서대로 뒤에 붙인다. 넘겨받은 목록 안에서 겹치는 곡도 한 번만 넣는다(목록의 key가 곡 id다) */
const appendNew = (prev: Music[], musics: Music[]): Music[] => {
  const next = [...prev];
  for (const music of musics) {
    if (!next.some((m) => m.id === music.id)) next.push(music);
  }
  return next;
};

export const ContentWriteModal = () => {
  const modalProps = useModalProps(MODAL_TYPES.WRITE);

  // 열려 있는 동안 다른 곡으로 다시 열리면(openModal이 새 값을 넘기면) 폼을 처음부터 다시 만든다.
  // 모바일에서는 풀 플레이어가 모달을 가린 채 남아 있어, 다른 곡에서 글쓰기를 또 누를 수 있다
  const [opened, setOpened] = useState({ modalProps, count: 0 });
  if (opened.modalProps !== modalProps) setOpened({ modalProps, count: opened.count + 1 });

  return <ContentWriteForm key={opened.count} initialMusics={modalProps?.initialMusics} />;
};

/**
 * 고른 곡과 표지 파일은 목록·표지·검색·등록이 함께 쓰므로 여기에 두고 props로 넘긴다.
 * 검색어와 검색창 열림은 MusicSearch가, 표지 미리보기는 CoverImgUploader가 가진다.
 */
function ContentWriteForm({ initialMusics = [] }: { initialMusics?: Music[] }) {
  const closeModal = useModalStore((s) => s.closeModal);
  const createPost = useCreatePost();

  const [selectedMusics, setSelectedMusics] = useState<Music[]>(() => appendNew([], initialMusics));
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [content, setContent] = useState('');

  // 등록 요청 중에는 다시 누를 수 없다(연달아 눌러 두 번 등록되지 않게)
  const isSubmitDisabled = selectedMusics.length === 0 || createPost.isPending;

  const handleAddMusics = (musics: Music[]) => setSelectedMusics((prev) => appendNew(prev, musics));
  const handleRemoveMusic = (id: string) => setSelectedMusics((prev) => prev.filter((m) => m.id !== id));
  const handleMoveMusic = (index: number, direction: 'up' | 'down') => setSelectedMusics((prev) => reorder(prev, index, direction));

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
    <ModalShell
      onClose={closeModal}
      closeOnBackdrop={false}
      ariaLabel="새 게시물 만들기"
      className="flex items-center justify-center bg-primary/40 backdrop-blur-sm p-4 animate-fade-in"
    >
      <ModalPanel className="w-full max-w-2xl shadow-[8px_8px_0px_0px_var(--color-primary)] max-h-[90vh] transition-all">
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-primary bg-white z-10 shrink-0">
          <h2 className="text-xl font-black text-primary">새 게시물 만들기</h2>
          <ModalCloseButton onClick={closeModal} ariaLabel="close" />
        </div>

        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar flex flex-col">
          <div className="flex flex-col md:flex-row gap-6 mb-8">
            <CoverImgUploader fallbackCover={selectedMusics[0]?.albumCoverUrl || DEFAULT_IMAGES.ALBUM} onSelectFile={setCoverFile} />
            <SelectedMusicList musics={selectedMusics} onRemove={handleRemoveMusic} onMove={handleMoveMusic} />
          </div>

          <MusicSearch onAddMusics={handleAddMusics} />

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
          <Button
            className="px-8 hover:shadow-[4px_4px_0px_0px_var(--color-accent-cyan)] disabled:shadow-none"
            disabled={isSubmitDisabled}
            onClick={handleSubmit}
          >
            등록
          </Button>
        </div>
      </ModalPanel>
    </ModalShell>
  );
}
