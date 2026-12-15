import { fireEvent, render, screen } from '@testing-library/react';

import { PANEL_Z_INDEX } from '@/constants';

import MobileBottomSheet from './MobileBottomSheet';

const renderSheet = (isOpen = true) => {
  const onClose = jest.fn();
  render(
    <MobileBottomSheet isOpen={isOpen} title="댓글" onClose={onClose}>
      <button type="button">안쪽 버튼</button>
    </MobileBottomSheet>,
  );
  return { onClose };
};

describe('MobileBottomSheet', () => {
  it('제목을 이름으로 한 대화상자로 그리고, 좁은 화면에서만 보인다', () => {
    renderSheet();

    expect(screen.getByRole('dialog', { name: '댓글' })).toHaveClass('lg:hidden');
  });

  it('패널 층에 그려, 시트에서 연 모달이 시트 위에 보인다', () => {
    renderSheet();

    expect(screen.getByRole('dialog', { name: '댓글' })).toHaveClass(PANEL_Z_INDEX);
  });

  it('닫혀 있으면 그리지 않는다', () => {
    renderSheet(false);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('배경을 누르면 닫고, 시트 안을 누르면 닫지 않는다', () => {
    const { onClose } = renderSheet();

    fireEvent.click(screen.getByRole('button', { name: '안쪽 버튼' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('dialog', { name: '댓글' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('닫기 버튼을 누르면 닫는다', () => {
    const { onClose } = renderSheet();

    fireEvent.click(screen.getByRole('button', { name: '닫기' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
