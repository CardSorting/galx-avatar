'use client';

import React from 'react';
import type { TransactionStatus } from '@/hooks/use-candy-machine';

interface TransactionStatusProps {
  status: TransactionStatus;
  network?: 'devnet' | 'mainnet-beta';
}

export const TransactionStatusDisplay: React.FC<TransactionStatusProps> = ({
  status,
  network = 'devnet',
}) => {
  const getStatusIcon = () => {
    switch (status.status) {
      case 'pending':
        return (
          <svg
            className="animate-spin h-5 w-5 text-blue-400"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        );
      case 'confirmed':
        return (
          <svg
            className="h-5 w-5 text-green-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        );
      case 'failed':
        return (
          <svg
            className="h-5 w-5 text-red-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        );
    }
  };

  const getStatusColor = () => {
    switch (status.status) {
      case 'pending':
        return 'border-blue-500/50 bg-blue-500/10';
      case 'confirmed':
        return 'border-green-500/50 bg-green-500/10';
      case 'failed':
        return 'border-red-500/50 bg-red-500/10';
    }
  };

  const getStatusText = () => {
    switch (status.status) {
      case 'pending':
        return 'Transaction Pending';
      case 'confirmed':
        return 'Transaction Confirmed';
      case 'failed':
        return 'Transaction Failed';
    }
  };

  const explorerUrl = status.signature
    ? `https://solscan.io/tx/${status.signature}?cluster=${network}`
    : null;

  return (
    <div
      className={`border rounded-xl p-4 ${getStatusColor()} transition-all`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">{getStatusIcon()}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-white">{getStatusText()}</p>
            {status.signature && (
              <a
                href={explorerUrl || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-slate-400 hover:text-accent transition-colors flex items-center gap-1"
              >
                View on Solscan
                <svg
                  className="h-3 w-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                  />
                </svg>
              </a>
            )}
          </div>
          {status.signature && (
            <p className="text-xs text-slate-400 mt-1 font-mono break-all">
              {status.signature.slice(0, 8)}...{status.signature.slice(-8)}
            </p>
          )}
          {status.error && (
            <p className="text-xs text-red-400 mt-1">{status.error}</p>
          )}
        </div>
      </div>
    </div>
  );
};

