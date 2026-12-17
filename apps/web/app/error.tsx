'use client';

import ErrorScreen from '@/components/ui/ErrorScreen';

export default function AppError({ error, reset }: { error: Error; reset: () => void }) {
  return <ErrorScreen error={error} reset={reset} className="h-[90vh]" />;
}
