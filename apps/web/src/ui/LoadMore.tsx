'use client';

import { useEffect } from 'react';
import { useInView } from 'react-intersection-observer';
import Button from './Button';
import LoadingSpinner from './LoadingSpinner';
import StateMessage from './StateMessage';
import styles from './LoadMore.module.css';

interface LoadMoreProps {
  hasNextPage: boolean;
  isFetching: boolean;
  /** 다음 페이지를 받지 못했는지 */
  isError: boolean;
  onLoadMore: () => void;
  /** 가로로 넘기는 목록(홈 피드 선반)의 끝에 둘 때 */
  direction?: 'vertical' | 'horizontal';
}

/** 세로 목록은 끝이 이만큼 보여야 부른다. 가로 목록 안에서는 끝 표시가 일부만 보이기 쉬워 조금이라도 보이면 부른다 */
const VISIBLE_RATIO = { vertical: 0.8, horizontal: 0 };

/**
 * 목록 끝에 둔다. 화면에 가까워지면(200px 앞) 다음 페이지를 부른다.
 * 실패하면 저절로 다시 부르지 않고 다시 시도 버튼을 보여 준다(끝이 보이는 동안 같은 요청이 끝없이 반복된다).
 * 첫 페이지를 받지 못한 것은 쓰는 쪽이 StateMessage로 알린다.
 */
export default function LoadMore({ hasNextPage, isFetching, isError, onLoadMore, direction = 'vertical' }: LoadMoreProps) {
  const { ref, inView: isInView } = useInView({ threshold: VISIBLE_RATIO[direction], rootMargin: '200px' });
  const shouldLoad = isInView && hasNextPage && !isError && !isFetching;

  useEffect(() => {
    if (shouldLoad) onLoadMore();
  }, [shouldLoad, onLoadMore]);

  if (!hasNextPage) return null;

  if (direction === 'horizontal') {
    return (
      <div ref={ref} className={styles.horizontal}>
        {isError && !isFetching ? (
          <Button variant="secondary" size="sm" onClick={onLoadMore} aria-label="더 불러오지 못했습니다. 다시 시도">
            다시 시도
          </Button>
        ) : (
          <LoadingSpinner hStyle={styles.horizontalSpinner} />
        )}
      </div>
    );
  }

  if (isError && !isFetching) return <StateMessage size="sm" title="더 불러오지 못했습니다." onRetry={onLoadMore} />;

  return (
    <div ref={ref}>
      <LoadingSpinner hStyle={styles.verticalSpinner} />
    </div>
  );
}
