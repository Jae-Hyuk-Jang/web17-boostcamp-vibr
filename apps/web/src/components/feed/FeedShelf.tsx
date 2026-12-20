'use client';

import type { FeedShelfDto } from '@repo/dto';
import { FEED_SHELF_TITLES } from '@/constants';
import { useFeedShelf } from '@/services/cache/feed';
import HorizontalScroller from '@/ui/HorizontalScroller';
import LoadMore from '@/ui/LoadMore';
import FeedShelfCard from './FeedShelfCard';

type Props = {
  shelf: FeedShelfDto;
};

/** 출처별 선반 하나: 제목과 가로로 넘기는 카드 줄. 끝에 닿으면 다음 카드를 불러온다 */
export default function FeedShelf({ shelf }: Props) {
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
