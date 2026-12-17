'use client';

import ErrorScreen from '@/ui/ErrorScreen';

export default function AppError({ error, reset }: { error: Error; reset: () => void }) {
  return <ErrorScreen error={error} resetErrorBoundary={reset} className="h-[90vh]" />;
}
