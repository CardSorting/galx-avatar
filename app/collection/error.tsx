'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { ErrorToast } from '@/components/layout/ErrorToast';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function CollectionError({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error('Collection error:', error);
  }, [error]);

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col items-center justify-center min-h-[60vh]">
      <div className="text-center space-y-4">
        <h2 className="text-2xl font-bold text-red-400">Something went wrong!</h2>
        <p className="text-slate-400">{error.message || 'An unexpected error occurred'}</p>
        <Button onClick={reset} variant="primary">
          Try again
        </Button>
      </div>
      <ErrorToast
        message={error.message || 'An unexpected error occurred in the collection'}
        onDismiss={() => {}}
      />
    </main>
  );
}

