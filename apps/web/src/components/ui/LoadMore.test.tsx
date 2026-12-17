import { fireEvent, render, screen } from '@testing-library/react';
import { useInView } from 'react-intersection-observer';
import LoadMore from './LoadMore';

jest.mock('react-intersection-observer', () => ({ useInView: jest.fn() }));

// 목록의 끝이 화면에 계속 보이는 상태
beforeEach(() => (useInView as jest.Mock).mockReturnValue({ ref: jest.fn(), inView: true }));

describe('LoadMore — 목록 끝에서 이어 받기', () => {
  it('화면에 보이면 다음 페이지를 부르고, 다음이 없으면 아무것도 그리지 않는다', () => {
    const onLoadMore = jest.fn();
    const { rerender, container } = render(<LoadMore hasNextPage isFetching={false} isError={false} onLoadMore={onLoadMore} />);
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    rerender(<LoadMore hasNextPage={false} isFetching={false} isError={false} onLoadMore={onLoadMore} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('실패하면 끝이 계속 보여도 저절로 다시 부르지 않고, 다시 시도를 누르면 부른다', () => {
    const onLoadMore = jest.fn();
    const { rerender } = render(<LoadMore hasNextPage isFetching isError={false} onLoadMore={onLoadMore} />);

    rerender(<LoadMore hasNextPage isFetching={false} isError onLoadMore={onLoadMore} />);
    expect(screen.getByText('더 불러오지 못했습니다.')).toBeInTheDocument();
    expect(onLoadMore).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    // 다시 받는 동안에는 버튼 대신 스피너를 보여 준다
    rerender(<LoadMore hasNextPage isFetching isError onLoadMore={onLoadMore} />);
    expect(screen.queryByRole('button', { name: '다시 시도' })).not.toBeInTheDocument();
  });
});
