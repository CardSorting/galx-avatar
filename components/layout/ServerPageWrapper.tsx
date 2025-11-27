import React from 'react';
import { Stepper } from '@/components/ui/Stepper';

interface ServerPageWrapperProps {
  children: React.ReactNode;
  showStepper?: boolean;
}

/**
 * Server Component - Page wrapper for consistent layout
 * Can wrap both server and client components as children
 */
export const ServerPageWrapper: React.FC<ServerPageWrapperProps> = ({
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

