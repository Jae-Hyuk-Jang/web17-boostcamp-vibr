import { fireEvent, render, screen } from '@testing-library/react';
import { Pencil, Trash2 } from 'lucide-react';
import { useCloseOnBackOrEscape } from '@/hooks/useCloseOnBackOrEscape';
import Menu from './Menu';

const renderMenu = (onCardClick = jest.fn()) => {
  const onEdit = jest.fn();
  const onDelete = jest.fn();
  render(
    <div onClick={onCardClick}>
      <Menu
        label="더보기"
        items={[
          { label: '수정', icon: Pencil, onSelect: onEdit },
          { label: '삭제', icon: Trash2, onSelect: onDelete, isDanger: true },
        ]}
      />
      <button type="button">다음 버튼</button>
    </div>,
  );
  return { onEdit, onDelete, onCardClick };
};
const trigger = () => screen.getByRole('button', { name: '더보기' });
const item = (name: string) => screen.queryByRole('button', { name });

describe('Menu — 더보기 메뉴', () => {
  it('항목을 누르면 메뉴를 닫고 그 동작만 한다. 감싼 카드의 클릭은 일어나지 않는다', () => {
    const { onEdit, onDelete, onCardClick } = renderMenu();

    fireEvent.click(trigger());
    fireEvent.click(item('수정')!);

    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onDelete).not.toHaveBeenCalled();
    expect(onCardClick).not.toHaveBeenCalled();
    expect(item('수정')).not.toBeInTheDocument();
    // 이어서 확인창이 떴다가 닫히면 포커스가 이 버튼으로 돌아온다
    expect(trigger()).toHaveFocus();
  });

  it('Tab으로 메뉴를 벗어나면 닫고, 메뉴 안에서 움직이면 열어 둔다', () => {
    renderMenu();
    trigger().focus();
    fireEvent.click(trigger());

    fireEvent.blur(trigger(), { relatedTarget: item('수정') });
    expect(item('수정')).toBeInTheDocument();

    fireEvent.blur(item('삭제')!, { relatedTarget: item('다음 버튼') });
    expect(item('수정')).not.toBeInTheDocument();
  });

  it('포커스가 갈 곳 없이 빠지면 열어 둔다(Safari에서 항목을 마우스로 누르는 순간)', () => {
    renderMenu();
    fireEvent.click(trigger());

    fireEvent.blur(trigger(), { relatedTarget: null });

    expect(item('수정')).toBeInTheDocument();
  });

  it('모달 안에서 연 메뉴는 Escape로 메뉴만 닫고, 한 번 더 눌러야 모달이 닫힌다', () => {
    const closeModal = jest.fn();
    function Modal() {
      useCloseOnBackOrEscape({ isOpen: true, onClose: closeModal });
      return <Menu label="더보기" items={[{ label: '수정', icon: Pencil, onSelect: jest.fn() }]} />;
    }
    render(<Modal />);
    fireEvent.click(trigger());

    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(item('수정')).not.toBeInTheDocument();
    expect(closeModal).not.toHaveBeenCalled();

    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(closeModal).toHaveBeenCalledTimes(1);
  });
});
