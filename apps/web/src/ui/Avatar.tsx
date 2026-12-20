import Image from 'next/image';
import { DEFAULT_IMAGES } from '@/constants/defaultImages';
import { coalesceImageSrc } from '@/utils/image';
import styles from './Avatar.module.css';

/** 받아 올 이미지 크기. 그리는 크기는 Avatar.module.css가 data-size로 정한다 */
const SIZE_PX = { sm: 36, md: 40, lg: 48 } as const;

interface AvatarProps {
  src: string | null | undefined;
  /** 사용자 이름. 이름을 옆에 글자로도 보여 주면 빈 문자열을 줘서 스크린리더가 두 번 읽지 않게 한다 */
  alt: string;
  size?: keyof typeof SIZE_PX;
  className?: string;
}

/** 사용자의 동그란 프로필 사진. 사진이 없으면 기본 그림을 보여 준다 */
export default function Avatar({ src, alt, size = 'md', className }: AvatarProps) {
  return (
    <Image
      src={coalesceImageSrc(src, DEFAULT_IMAGES.PROFILE)}
      alt={alt}
      width={SIZE_PX[size]}
      height={SIZE_PX[size]}
      data-size={size}
      className={className ? `${styles.avatar} ${className}` : styles.avatar}
    />
  );
}
