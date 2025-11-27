import React from 'react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  message?: string;
  className?: string;
}

const sizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
  xl: 'h-10 w-10',
};

/**
 * Server Component - Loading spinner for server-side rendering
 * Pure UI component with no client-side interactivity
 */
export const ServerLoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  message,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center gap-4 ${className}`}>
      <svg
        className={`animate-spin ${sizeClasses[size]} text-indigo-500`}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
      {message && <p className="text-slate-400">{message}</p>}
    </div>
  );
};

interface ServerPageLoadingProps {
  message?: string;
}

/**
 * Server Component - Full page loading state
 * Used in loading.tsx files which are server components by default
 */
export const ServerPageLoading: React.FC<ServerPageLoadingProps> = ({
  message = 'Loading...',
}) => {
  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col items-center">
      <div className="w-full mt-8 flex items-center justify-center py-20">
        <ServerLoadingSpinner size="xl" message={message} />
      </div>
    </main>
  );
};

