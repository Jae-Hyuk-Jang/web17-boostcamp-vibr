'use client';

import ErrorScreen from '@/ui/ErrorScreen';
import styles from './error.module.css';

export default function AppError({ error, reset }: { error: Error; reset: () => void }) {
  return <ErrorScreen error={error} resetErrorBoundary={reset} className={styles.page} />;
}
