import React from 'react';
import Link from 'next/link';

/**
 * Server Component - Header with navigation
 * No client-side interactivity needed, rendering server-side for better performance
 */
export const Header: React.FC = () => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/ideation" className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <span className="text-lg" role="img" aria-label="logo">🐝</span>
          </div>
          <h1 className="font-display font-bold text-xl tracking-tight text-white">
            Dream<span className="text-indigo-400">BeesArt</span>
          </h1>
        </Link>
        <div className="flex items-center gap-4">
           <div className="hidden sm:block text-xs text-slate-500 font-mono bg-slate-800 px-3 py-1.5 rounded-md border border-slate-700">
             gemini-2.5-flash-image
           </div>
        </div>
      </div>
    </header>
  );
};

