'use client';

import React, { useEffect } from 'react';
import { AuthProvider } from './AuthProvider';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { ErrorBoundary } from '@/components/errors';
import { initializeGlobalErrorHandlers } from '@/lib/errors/global-error-handlers';

interface ProvidersProps {
  children: React.ReactNode;
}

export default function Providers({ children }: ProvidersProps) {
  // Initialize global error handlers once on mount
  useEffect(() => {
    initializeGlobalErrorHandlers();
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          {children}
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

