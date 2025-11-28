'use client';

import { useEffect } from 'react';

const isProduction = process.env.NODE_ENV === 'production';

export default function StudioError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Always log full error details in console for debugging
    console.error('Studio error:', error);
  }, [error]);

  // In production, don't expose error messages to users
  const displayMessage = isProduction
    ? 'An unexpected error occurred in the studio. Please try again.'
    : (error.message || 'An unexpected error occurred in the studio.');

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="glass rounded-2xl p-8 max-w-md mx-auto text-center">
        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-red-500/10 flex items-center justify-center">
          <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 className="text-xl font-display font-bold text-white mb-2">Something went wrong!</h2>
        <p className="text-slate-400 text-sm mb-6">
          {displayMessage}
        </p>
        <button
          onClick={reset}
          className="px-6 py-2 bg-accent hover:bg-accent-400 text-surface-DEFAULT rounded-lg font-medium transition-colors"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

