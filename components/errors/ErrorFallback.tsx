'use client';

import React from 'react';
import { ErrorInfo } from 'react';
import { Button } from '@/components/ui/Button';

interface ErrorFallbackProps {
  error: Error;
  resetErrorBoundary: () => void;
  errorInfo?: ErrorInfo | null;
  title?: string;
  showDetails?: boolean;
}

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Default fallback UI for error boundaries
 * Provides a user-friendly error message with recovery options
 */
export function ErrorFallback({
  error,
  resetErrorBoundary,
  errorInfo,
  title = 'Something went wrong',
  showDetails = !isProduction,
}: ErrorFallbackProps) {
  const handleReload = () => {
    window.location.reload();
  };

  const handleGoHome = () => {
    window.location.href = '/';
  };

  // Determine if this is a known error type
  const isNetworkError = error.message.toLowerCase().includes('network') ||
    error.message.toLowerCase().includes('fetch') ||
    error.message.toLowerCase().includes('connection');

  const isChunkError = error.message.includes('ChunkLoadError') ||
    error.message.includes('Loading chunk');

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface px-4 py-8">
      <div className="max-w-md w-full glass rounded-2xl p-8 text-center">
        {/* Error Icon */}
        <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-red-500/10 flex items-center justify-center">
          <svg
            className="w-10 h-10 text-red-400"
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

        {/* Error Title */}
        <h1 className="text-2xl font-display font-bold text-white mb-3">
          {title}
        </h1>

        {/* Error Message */}
        <p className="text-slate-400 text-sm mb-2">
          {isProduction
            ? 'An unexpected error occurred. Please try again or contact support if the problem persists.'
            : error.message || 'An unexpected error occurred.'}
        </p>

        {/* Specific Error Guidance */}
        {isNetworkError && (
          <p className="text-amber-400 text-xs mb-4 mt-2">
            This appears to be a network issue. Please check your connection and try again.
          </p>
        )}

        {isChunkError && (
          <p className="text-amber-400 text-xs mb-4 mt-2">
            The application has been updated. Please refresh the page to get the latest version.
          </p>
        )}

        {/* Error Details (Development Only) */}
        {showDetails && errorInfo && (
          <details className="mt-6 text-left">
            <summary className="text-xs text-slate-500 cursor-pointer hover:text-slate-400 mb-2">
              Error Details (Development Only)
            </summary>
            <div className="bg-surface-50 rounded-lg p-4 mt-2 overflow-auto max-h-60">
              <p className="text-xs font-mono text-red-400 mb-2 break-words">
                {error.message}
              </p>
              <pre className="text-xs text-slate-400 whitespace-pre-wrap break-words">
                {errorInfo.componentStack ?? 'No component stack available'}
              </pre>
            </div>
          </details>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 mt-8 justify-center">
          <Button
            onClick={resetErrorBoundary}
            variant="primary"
            className="w-full sm:w-auto"
          >
            Try Again
          </Button>
          {isChunkError ? (
            <Button
              onClick={handleReload}
              variant="secondary"
              className="w-full sm:w-auto"
            >
              Refresh Page
            </Button>
          ) : (
            <Button
              onClick={handleGoHome}
              variant="secondary"
              className="w-full sm:w-auto"
            >
              Go Home
            </Button>
          )}
        </div>

        {/* Support Link */}
        <p className="text-xs text-slate-500 mt-6">
          Need help?{' '}
          <a
            href={`mailto:support@example.com?subject=Error Report&body=Error: ${encodeURIComponent(error.message)}`}
            className="text-accent hover:text-accent-400 underline"
          >
            Contact Support
          </a>
        </p>
      </div>
    </div>
  );
}

