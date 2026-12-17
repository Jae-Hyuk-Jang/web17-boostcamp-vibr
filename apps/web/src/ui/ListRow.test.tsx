import { fireEvent, render, screen } from '@testing-library/react';
import ListRow from './ListRow';
import { createLinkRouterWrapper } from '@/test-utils/LinkRouterWrapper';

describe('ListRow — 목록의 한 줄', () => {
  it('onClick을 주면 그림과 글자가 버튼이 되고, 끝에 둔 버튼을 눌러도 onClick은 불리지 않는다', () => {
    const onPlay = jest.fn();
    const onRemove = jest.fn();
    render(
      <ul>
        <ListRow
          media={<span />}
          title="곡 제목"
          subtitle="가수"
          onClick={onPlay}
          after={
            <button type="button" onClick={onRemove}>
              빼기
            </button>
          }
        />
      </ul>,
    );

    fireEvent.click(screen.getByRole('button', { name: '빼기' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onPlay).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /곡 제목/ }));
    expect(onPlay).toHaveBeenCalledTimes(1);
  });

  it('onClick이 없으면 누를 수 있는 것으로 그리지 않고, 고른 줄은 aria-current로 알린다', () => {
    render(
      <ul>
        <ListRow media={<span />} title="곡 제목" isActive />
      </ul>,
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('listitem')).toHaveAttribute('aria-current', 'true');
  });

  it('href를 주면 그림과 글자가 링크가 되고, 앱 안에서 이동할 때 onClick을 부른다', () => {
    const push = jest.fn();
    const onNavigate = jest.fn();
    render(
      <ul>
        <ListRow media={<span />} title="Alice" href="/profile/user-1" onClick={onNavigate} actionTitle="프로필 보기" />
      </ul>,
      { wrapper: createLinkRouterWrapper(push) },
    );

    const link = screen.getByRole('link', { name: 'Alice' });
    expect(link).toHaveAttribute('href', '/profile/user-1');
    expect(link).toHaveAttribute('title', '프로필 보기');

    fireEvent.click(link);
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith('/profile/user-1', expect.anything());

    // 새 탭으로 열 때는 지금 화면에서 아무것도 하지 않는다
    fireEvent.click(link, { ctrlKey: true });
    expect(onNavigate).toHaveBeenCalledTimes(1);
  });

  it('끌어서 옮기는 행이면 손잡이를 그린다', () => {
    const { rerender } = render(
      <ul>
        <ListRow media={<span />} title="곡 제목" />
      </ul>,
    );
    expect(screen.getByRole('listitem').querySelector('.cursor-grab')).toBeNull();

    rerender(
      <ul>
        <ListRow media={<span />} title="곡 제목" draggable />
      </ul>,
    );
    expect(screen.getByRole('listitem')).toHaveAttribute('draggable', 'true');
    expect(screen.getByRole('listitem').querySelector('.cursor-grab')).toHaveAttribute('aria-hidden', 'true');
  });
});
