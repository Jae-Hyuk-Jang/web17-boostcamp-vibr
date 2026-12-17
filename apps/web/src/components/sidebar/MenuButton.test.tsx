import { render, screen } from '@testing-library/react';
import { Bell } from 'lucide-react';

import MenuButton from './MenuButton';
import { SidebarItemType } from '@/constants';

describe('MenuButton — 사이드바 메뉴 버튼', () => {
  it.each([
    ['접힌', false],
    ['펼친', true],
  ])('%s 사이드바에서 알림 수 배지가 있어도 이름은 메뉴 이름이다', (_, isExpanded) => {
    render(
      <MenuButton type={SidebarItemType.NOTIFICATION} Icon={Bell} label="알림" onClick={jest.fn()} isActive={false} shouldShowSpan={isExpanded}>
        <span>2</span>
      </MenuButton>,
    );

    expect(screen.getByRole('button', { name: '알림' })).toBeInTheDocument();
  });
});
