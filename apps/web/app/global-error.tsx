'use client';

import './globals.css';
import ErrorScreen from '@/ui/ErrorScreen';
import styles from './error.module.css';

/**
 * 루트 레이아웃(헤더, 사이드바, 플레이어, 하단 내비)에서 난 오류를 받는다. app/error.tsx는 페이지만 감싸서 이 오류를 받지 못한다.
 * 레이아웃을 대신해 그리므로 html과 body를 직접 둔다. 모달과 모바일 시트는 각자의 오류 경계가 먼저 받는다.
 */
export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="ko">
      <body>
        <ErrorScreen error={error} resetErrorBoundary={reset} className={styles.global} />
      </body>
    </html>
  );
}
