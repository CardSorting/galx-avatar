import React from 'react';

interface PageLayoutProps {
  children: React.ReactNode;
}

/**
 * Server Component - Consistent page layout structure
 * This can be used to wrap pages and ensure consistent structure
 */
export const PageLayout: React.FC<PageLayoutProps> = ({ children }) => {
  return (
    <div className="flex-1 w-full">
      {children}
    </div>
  );
};

