import { act, fireEvent, screen } from '@testing-library/react';

/** 대화상자의 배경을 누른다. 대화상자(role="dialog")는 패널이고, 그 부모가 화면을 덮는 배경이다 */
export const clickBackdrop = (name?: string) => fireEvent.click(screen.getByRole('dialog', { name }).parentElement as HTMLElement);

/** jsdom은 뒤로가기를 setTimeout(0)을 두세 번 거쳐 처리한다(SessionHistory). 한 번 더 넘겨 다음 이동이 없음을 확인한다 */
const TRAVERSAL_HOPS = 4;

/**
 * 브라우저의 뒤로가기. 남은 히스토리 항목을 건너뛰면 훅이 popstate 처리 중에 한 번 더 뒤로 가므로,
 * popstate가 더 오지 않을 때까지 기다린다. 같은 지연의 타이머는 만든 순서대로 돌아 jsdom의 처리를 앞지르지 않는다
 */
export const pressBack = () =>
  act(
    () =>
      new Promise<void>((resolve) => {
        let latest = 0;
        const waitForQuiet = (popCount: number, hopsLeft: number) => {
          if (popCount !== latest) return;
          if (hopsLeft === 0) {
            window.removeEventListener('popstate', handlePopState);
            resolve();
            return;
          }
          setTimeout(() => waitForQuiet(popCount, hopsLeft - 1), 0);
        };
        const handlePopState = () => {
          latest += 1;
          waitForQuiet(latest, TRAVERSAL_HOPS);
        };
        window.addEventListener('popstate', handlePopState);
        history.back();
      }),
  );
