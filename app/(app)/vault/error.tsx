'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Error boundary for vault pages
 */
export default function VaultError({ error, reset }: ErrorProps) {
  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="text-center py-20">
        <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-red-500/10 flex items-center justify-center">
          <span className="text-4xl">⚠️</span>
        </div>
        <h2 className="text-2xl font-semibold text-white mb-2">Something went wrong</h2>
        <p className="text-slate-400 mb-6">
          {error.message || 'An unexpected error occurred while loading the vault.'}
        </p>
        <div className="flex gap-3 justify-center">
          <Button onClick={reset} variant="primary">
            Try again
          </Button>
          <Button onClick={() => window.location.href = '/vault'} variant="secondary">
            Go to Vault
          </Button>
        </div>
      </div>
    </div>
  );
}

