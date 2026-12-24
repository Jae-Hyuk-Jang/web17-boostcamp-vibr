import Image from 'next/image';
import { Music } from 'lucide-react';
import { PLAYLIST_COVER_MOSAIC_COUNT } from '@repo/dto/values';
import styles from './PlaylistCover.module.css';

interface PlaylistCoverProps {
  title: string;
  /** 서버가 커버 규칙으로 고른 이미지 0·1·4개 */
  coverImageUrls: string[];
  /** next/image sizes. 커버가 화면에서 차지하는 폭 */
  sizes: string;
}

/** 기본 커버 색의 가짓수(PlaylistCover.module.css의 data-gradient 0~3) */
const DEFAULT_COVER_GRADIENT_COUNT = 4;

/** 곡이 없을 때 쓰는 기본 커버 색. 같은 제목은 늘 같은 색이 되도록 제목으로 고른다 */
const pickGradient = (title: string) => {
  const hash = [...title].reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) >>> 0, 0);
  return hash % DEFAULT_COVER_GRADIENT_COUNT;
};

/**
 * 플레이리스트 커버. 이미지 개수대로 그린다.
 * 0개: 기본 커버, 1개: 한 장, 4개: 2×2(합친 이미지를 만들지 않고 화면에서 배치)
 */
export default function PlaylistCover({ title, coverImageUrls, sizes }: PlaylistCoverProps) {
  if (coverImageUrls.length === 0) {
    return (
      <div role="img" aria-label={`${title} 기본 커버`} className={styles.cover} data-layout="empty" data-gradient={pickGradient(title)}>
        <Music aria-hidden className={styles.emptyIcon} strokeWidth={2.5} />
      </div>
    );
  }

  // 서버는 0·1·4개만 보내지만, 모자이크에 모자라면 첫 장만 그린다
  const isMosaic = coverImageUrls.length >= PLAYLIST_COVER_MOSAIC_COUNT;
  if (!isMosaic) {
    return (
      <div className={styles.cover}>
        <Image src={coverImageUrls[0]!} alt={`${title} 커버`} fill sizes={sizes} className={styles.image} />
      </div>
    );
  }

  // 2×2 격자. PLAYLIST_COVER_MOSAIC_COUNT(4)를 바꾸면 격자 크기도 함께 바꾼다
  return (
    <div role="img" aria-label={`${title} 커버`} className={styles.cover} data-layout="mosaic">
      {coverImageUrls.slice(0, PLAYLIST_COVER_MOSAIC_COUNT).map((url, index) => (
        <div key={`${url}-${index}`} className={styles.cell}>
          <Image src={url} alt="" fill sizes={`calc((${sizes}) / 2)`} className={styles.image} />
        </div>
      ))}
    </div>
  );
}
