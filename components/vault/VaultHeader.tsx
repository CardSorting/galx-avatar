'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';

interface VaultHeaderProps {
  avatarCount: number;
}

/**
 * Server component for vault page header
 * Static content that doesn't need client-side interactivity
 */
export const VaultHeader: React.FC<VaultHeaderProps> = ({ avatarCount }) => {
  const router = useRouter();
  
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-display font-bold text-white">Library</h1>
            <span className="text-sm px-2 py-1 bg-accent/20 text-accent border border-accent/30 rounded-full">
              Archive & series
            </span>
          </div>
          <h2 className="text-xl font-semibold text-white">Vault</h2>
        </div>

        <Button
          onClick={() => router.push('/create')}
          variant="primary"
          leftIcon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          }
        >
          Create New
        </Button>
      </div>

      <div className="bg-gradient-to-r from-surface-50 to-surface-100 border border-white/[0.06] rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-2">Organize your work</h3>
        <p className="text-slate-400 text-sm mb-4">
          Revisit prompts, bundle collections, and keep the best sets together.
        </p>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-slate-300 flex items-center gap-2">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            Browse collection
          </span>
          <span className="text-slate-300 flex items-center gap-2">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
            Save
          </span>
          <span className="text-slate-500">• {avatarCount} avatars total</span>
        </div>
      </div>
    </div>
  );
};

