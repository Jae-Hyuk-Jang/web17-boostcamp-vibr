import { fireEvent, render, screen, within } from '@testing-library/react';

import { clickBackdrop } from '@/test-utils/layerTestUtils';
import ConfirmOverlay from './ConfirmOverlay';

describe('ConfirmOverlay', () => {
  const renderInCard = () => {
    const onCardClick = jest.fn();
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    // 게시글 카드처럼 눌리면 상세를 여는 항목 안에서 그린다
    render(
      <article onClick={onCardClick}>
        <ConfirmOverlay open title="게시글을 삭제할까요?" onConfirm={onConfirm} onCancel={onCancel} />
      </article>,
    );
    return { onCardClick, onConfirm, onCancel, dialog: screen.getByRole('dialog', { name: '게시글을 삭제할까요?' }) };
  };

  it('확인과 취소는 각자의 함수를 부른다', () => {
    const { onConfirm, onCancel, dialog } = renderInCard();

    fireEvent.click(within(dialog).getByRole('button', { name: '삭제' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '취소' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('body에 그려도 안의 클릭이 감싼 항목의 클릭으로 올라가지 않는다(카드가 상세를 열지 않게)', () => {
    const { onCardClick, dialog } = renderInCard();

    fireEvent.click(within(dialog).getByRole('button', { name: '취소' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '삭제' }));
    clickBackdrop('게시글을 삭제할까요?');

    expect(onCardClick).not.toHaveBeenCalled();
  });

  it('Escape를 누르면 취소한다', () => {
    const { onCancel, onConfirm } = renderInCard();

    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('열려 있지 않으면 그리지 않는다', () => {
    render(<ConfirmOverlay open={false} onConfirm={jest.fn()} onCancel={jest.fn()} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
