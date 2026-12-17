import Image from 'next/image';
import { twMerge } from 'tailwind-merge';
import { DEFAULT_IMAGES } from '@/constants/defaultImages';
import { coalesceImageSrc } from '@/utils/image';

const SIZES = {
  md: { width: 40, height: 40, className: 'size-10' },
  lg: { width: 48, height: 48, className: 'size-12' },
  // 유튜브 섬네일(16:9)
  wide: { width: 86, height: 48, className: 'h-12 w-21.5' },
} as const;

interface AlbumCoverProps {
  src: string | null | undefined;
  size?: keyof typeof SIZES;
  className?: string;
}

/**
 * 곡·플레이리스트의 작은 표지(목록의 한 줄, 미니 플레이어, 알림). 표지가 없으면 기본 그림을, 받는 동안에는 회색 바탕을 보여 준다.
 * 제목을 옆에 글자로 함께 보여 주므로 스크린리더는 읽지 않는다(alt="").
 */
export default function AlbumCover({ src, size = 'md', className }: AlbumCoverProps) {
  const { width, height, className: sizeClassName } = SIZES[size];
  return (
    <Image
      src={coalesceImageSrc(src, DEFAULT_IMAGES.ALBUM)}
      alt=""
      width={width}
      height={height}
      className={twMerge('shrink-0 bg-gray-4 object-cover', sizeClassName, className)}
    />
  );
}
