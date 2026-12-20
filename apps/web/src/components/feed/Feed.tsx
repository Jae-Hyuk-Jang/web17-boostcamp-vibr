'use client';

import Link from 'next/link';
import { Play } from 'lucide-react';
import type { FeedShelfDto, FeedShelfItemDto } from '@repo/dto';
import { PlaylistCover } from '@/components/playlist';
import { FEED_SHELF_CARD_IMAGE_SIZES, FEED_SHELF_CARD_WIDTH_CLASS_NAME, FEED_SHELF_TITLES } from '@/constants';
import { useFeedShelf, useFeedShelves } from '@/services/cache/feed';
import { MODAL_TYPES, useModalStore, usePlayerStore } from '@/stores';
import HorizontalScroller from '@/ui/HorizontalScroller';
import LoadMore from '@/ui/LoadMore';
import LoadingSpinner from '@/ui/LoadingSpinner';
import StateMessage from '@/ui/StateMessage';

/** 홈 피드: 서버가 정한 순서대로 출처별 선반을 보여 준다 */
export default function Feed() {
  const { data, isPending, isError, refetch } = useFeedShelves();

  if (isPending) return <LoadingSpinner hStyle="py-16" label="피드를 불러오는 중..." />;

  if (isError) return <StateMessage size="lg" title="피드를 불러오지 못했습니다." onRetry={() => void refetch()} />;

  if (data.shelves.length === 0) {
    return <StateMessage size="lg" title="아직 공개된 플레이리스트가 없어요." description="첫 플레이리스트를 공유해 보세요." />;
  }

  return (
    <div className="space-y-8 md:space-y-10 py-6 md:py-8">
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
          <h2 id={headingId} className="text-xl md:text-2xl font-black text-primary">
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
    <article className={`${FEED_SHELF_CARD_WIDTH_CLASS_NAME} shrink-0 snap-start`}>
      <div className="group relative">
        <button
          type="button"
          // 플레이리스트 페이지가 생기기 전까지는 반응 기록 상세 모달로 연다
          onClick={() => openModal(MODAL_TYPES.POST_DETAIL, { postId: item.reactionId })}
          aria-label={`${playlist.title} 열기`}
          className="block w-full overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-[6px_6px_0px_0px_#00EBC7] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-cyan"
        >
          <PlaylistCover title={playlist.title} coverImageUrls={playlist.coverImageUrls} sizes={FEED_SHELF_CARD_IMAGE_SIZES} />
        </button>
        {hasMusic && (
          <button
            type="button"
            onClick={() => playAll(item.musics)}
            aria-label={`${playlist.title} 전체 재생`}
            className="absolute bottom-2 right-2 flex size-10 items-center justify-center rounded-full border-2 border-primary bg-accent-yellow text-primary shadow-[2px_2px_0px_0px_#00214D] transition-opacity lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100"
          >
            <Play aria-hidden className="size-5 fill-current" />
          </button>
        )}
      </div>
      <h3 className="mt-2 text-sm font-bold leading-snug text-primary line-clamp-2">{playlist.title}</h3>
      <Link href={`/profile/${owner.id}`} className="block max-w-full truncate text-xs text-gray-500 hover:text-accent-pink">
        {owner.nickname}
      </Link>
    </article>
  );
}
