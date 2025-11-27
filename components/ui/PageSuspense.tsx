'use client';

import React, { Suspense } from 'react';
import { PageLoading } from './LoadingSpinner';

interface PageSuspenseProps {
  children: React.ReactNode;
  fallbackMessage?: string;
}

/**
 * Wrapper component that provides consistent Suspense fallback UI
 */
export const PageSuspense: React.FC<PageSuspenseProps> = ({
  children,
  fallbackMessage,
}) => {
  return (
    <Suspense fallback={<PageLoading message={fallbackMessage} />}>
      {children}
    </Suspense>
  );
};

