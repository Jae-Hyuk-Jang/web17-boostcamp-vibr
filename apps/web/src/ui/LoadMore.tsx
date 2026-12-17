'use client';

import { useInfiniteScrollTrigger } from '@/hooks/useInfiniteScrollTrigger';
import LoadingSpinner from './LoadingSpinner';
import StateMessage from './StateMessage';

interface LoadMoreProps {
  hasNextPage: boolean;
  isFetching: boolean;
  /** 다음 페이지를 받지 못했는지 */
  isError: boolean;
  onLoadMore: () => void;
}

/**
 * 목록 끝에 둔다. 화면에 보이면 다음 페이지를 부른다.
 * 실패하면 저절로 다시 부르지 않고 다시 시도 버튼을 보여 준다(끝이 보이는 동안 같은 요청이 끝없이 반복된다).
 * 첫 페이지를 받지 못한 것은 쓰는 쪽이 StateMessage로 알린다.
 */
export default function LoadMore({ hasNextPage, isFetching, isError, onLoadMore }: LoadMoreProps) {
  const ref = useInfiniteScrollTrigger({
    hasNextPage: hasNextPage && !isError,
    isFetchingNextPage: isFetching,
    fetchNextPage: onLoadMore,
  });

  if (!hasNextPage) return null;
  if (isError && !isFetching) return <StateMessage size="sm" title="더 불러오지 못했습니다." onRetry={onLoadMore} />;

  return (
    <div ref={ref}>
      <LoadingSpinner hStyle="py-6" />
    </div>
  );
}
