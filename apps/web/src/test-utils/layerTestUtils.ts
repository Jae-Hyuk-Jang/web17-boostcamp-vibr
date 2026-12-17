import { act, fireEvent, screen } from '@testing-library/react';

/** 대화상자의 배경을 누른다. 대화상자(role="dialog")는 패널이고, 그 부모가 화면을 덮는 배경이다 */
export const clickBackdrop = (name?: string) => fireEvent.click(screen.getByRole('dialog', { name }).parentElement as HTMLElement);

/** 브라우저의 뒤로가기. jsdom의 이동은 비동기고, 남은 히스토리 항목을 건너뛰면 두 번 일어나므로 잠시 기다린다 */
export const pressBack = () =>
  act(async () => {
    history.back();
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
