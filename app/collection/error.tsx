'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { logError } from '@/lib/errors/error-logger';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

const isProduction = process.env.NODE_ENV === 'production';

export default function CollectionError({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log error for monitoring
    logError(error, {
      page: 'collection',
      digest: error.digest,
    });
  }, [error]);

  // Sanitize error message in production
  const displayMessage = isProduction
    ? 'An unexpected error occurred while loading the collection. Please try again.'
    : (error.message || 'An unexpected error occurred');

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col items-center justify-center min-h-[60vh]">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-500/10 flex items-center justify-center">
          <svg
            className="w-8 h-8 text-red-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-red-400">Something went wrong!</h2>
        <p className="text-slate-400">{displayMessage}</p>
        <Button onClick={reset} variant="primary">
          Try again
        </Button>
      </div>
    </main>
  );
}

