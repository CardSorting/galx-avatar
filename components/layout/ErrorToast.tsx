'use client';

import React from 'react';

interface ErrorToastProps {
  message: string;
  onDismiss: () => void;
}

export const ErrorToast: React.FC<ErrorToastProps> = ({ message, onDismiss }) => {
  return (
    <div className="fixed bottom-6 right-6 max-w-sm bg-red-950/90 text-red-50 p-4 rounded-xl shadow-2xl border border-red-500/50 flex items-start gap-3 backdrop-blur-md z-[100] animate-bounce-in">
      <svg className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <div className="flex-1">
        <h4 className="font-bold text-sm text-red-200">System Error</h4>
        <p className="text-sm mt-1 opacity-90">{message}</p>
        <button 
          onClick={onDismiss} 
          className="text-xs font-semibold text-red-300 underline mt-3 hover:text-white transition-colors"
        >
          Dismiss Message
        </button>
      </div>
    </div>
  );
};

