import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Image as ImageIcon } from 'lucide-react';

type Props = {
  /** 고른 파일이 없을 때 보여 줄 표지 */
  fallbackCover: string;
  onSelectFile: (file: File) => void;
};

export const CoverImgUploader = ({ fallbackCover, onSelectFile }: Props) => {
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
};
