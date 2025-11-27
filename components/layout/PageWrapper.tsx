'use client';

import React from 'react';
import { Stepper } from '@/components/ui/Stepper';

interface PageWrapperProps {
  children: React.ReactNode;
  showStepper?: boolean;
}

/**
 * Consistent page wrapper component following Next.js 15 best practices
 */
export const PageWrapper: React.FC<PageWrapperProps> = ({
  children,
  showStepper = true,
}) => {
  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col items-center">
      {showStepper && <Stepper />}
      {children}
    </main>
  );
};

