import { fireEvent, render, screen, within } from '@testing-library/react';

import { PANEL_Z_INDEX } from '@/constants';

import MobileBottomSheet from './MobileBottomSheet';

jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: jest.fn() }) }));

function Broken(): never {
  throw new Error('검색 결과 오류');
}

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

  it('내용에서 오류가 나면 시트 안에 오류 화면을 그리고, 시트는 닫을 수 있다', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined); // React가 잡은 오류를 찍는다
    const onClose = jest.fn();
    render(
      <MobileBottomSheet isOpen title="검색" onClose={onClose}>
        <Broken />
      </MobileBottomSheet>,
    );

    const sheet = screen.getByRole('dialog', { name: '검색' });
    expect(within(sheet).getByText('검색 결과 오류')).toBeInTheDocument();
    expect(within(sheet).getByRole('button', { name: '다시 시도' })).toBeInTheDocument();

    fireEvent.click(within(sheet).getByRole('button', { name: '닫기' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    jest.restoreAllMocks();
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
