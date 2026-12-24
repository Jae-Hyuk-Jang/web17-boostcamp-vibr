'use client';

import Link from 'next/link';
import { Play } from 'lucide-react';
import type { FeedShelfDto, FeedShelfItemDto } from '@repo/dto';
import { PlaylistCover } from '@/components/playlist';
import { FEED_SHELF_CARD_IMAGE_SIZES, FEED_SHELF_TITLES } from '@/constants';
import { useFeedShelf, useFeedShelves } from '@/services/cache/feed';
import { MODAL_TYPES, useModalStore, usePlayerStore } from '@/stores';
import HorizontalScroller from '@/ui/HorizontalScroller';
import LoadMore from '@/ui/LoadMore';
import LoadingSpinner from '@/ui/LoadingSpinner';
import StateMessage from '@/ui/StateMessage';
import styles from './Feed.module.css';

/** 홈 피드: 서버가 정한 순서대로 출처별 선반을 보여 준다 */
export default function Feed() {
  const { data, isPending, isError, refetch } = useFeedShelves();

  if (isPending) return <LoadingSpinner hStyle={styles.loading} label="피드를 불러오는 중..." />;

  if (isError) return <StateMessage size="lg" title="피드를 불러오지 못했습니다." onRetry={() => void refetch()} />;

  if (data.shelves.length === 0) {
    return <StateMessage size="lg" title="아직 공개된 플레이리스트가 없어요." description="첫 플레이리스트를 공유해 보세요." />;
  }

  return (
    <div className={styles.shelves}>
      {data.shelves.map((shelf) => (
        <FeedShelf key={shelf.key} shelf={shelf} />
      ))}
    </div>
  );
}

type FeedShelfProps = {
  shelf: FeedShelfDto;
};

/** 출처별 선반 하나: 제목과 가로로 넘기는 카드 줄. 끝에 닿으면 다음 카드를 불러온다 */
function FeedShelf({ shelf }: FeedShelfProps) {
  const { data: items, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = useFeedShelf(shelf);

  const title = FEED_SHELF_TITLES[shelf.key];
  const headingId = `feed-shelf-${shelf.key}`;

  return (
    <section aria-labelledby={headingId}>
      <HorizontalScroller
        label={title}
        heading={
          <h2 id={headingId} className={styles.shelfTitle}>
            {title}
          </h2>
        }
      >
        {items.map((item) => (
          <FeedShelfCard key={item.reactionId} item={item} />
        ))}
        <LoadMore
          direction="horizontal"
          hasNextPage={hasNextPage}
          isFetching={isFetchingNextPage}
          isError={isFetchNextPageError}
          onLoadMore={() => void fetchNextPage()}
        />
      </HorizontalScroller>
    </section>
  );
}

type FeedShelfCardProps = {
  item: FeedShelfItemDto;
};

/** 선반 카드: 커버, 제목, 만든 사람만 보여 준다. 소개 글과 좋아요·댓글은 눌렀을 때 상세에서 */
function FeedShelfCard({ item }: FeedShelfCardProps) {
  const openModal = useModalStore((s) => s.openModal);
  const playAll = usePlayerStore((s) => s.playAll);
  const { playlist, owner } = item;
  const hasMusic = item.musics.length > 0;

  return (
    <article className={styles.card}>
      <div className={styles.coverArea}>
        <button
          type="button"
          // 플레이리스트 페이지가 생기기 전까지는 반응 기록 상세 모달로 연다
          onClick={() => openModal(MODAL_TYPES.POST_DETAIL, { postId: item.reactionId })}
          aria-label={`${playlist.title} 열기`}
          className={styles.open}
        >
          <PlaylistCover title={playlist.title} coverImageUrls={playlist.coverImageUrls} sizes={FEED_SHELF_CARD_IMAGE_SIZES} />
        </button>
        {hasMusic && (
          <button type="button" onClick={() => playAll(item.musics)} aria-label={`${playlist.title} 전체 재생`} className={styles.play}>
            <Play aria-hidden className={styles.playIcon} />
          </button>
        )}
      </div>
      <h3 className={styles.title}>{playlist.title}</h3>
      <Link href={`/profile/${owner.id}`} className={styles.owner}>
        {owner.nickname}
      </Link>
    </article>
  );
}
