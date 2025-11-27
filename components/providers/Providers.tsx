'use client';

import React from 'react';
import { AuthProvider } from './AuthProvider';
import { ToastProvider } from '@/components/ui/ToastProvider';

interface ProvidersProps {
  children: React.ReactNode;
}

export default function Providers({ children }: ProvidersProps) {
  return (
    <AuthProvider>
      <ToastProvider>
        {children}
      </ToastProvider>
    </AuthProvider>
  );
}

