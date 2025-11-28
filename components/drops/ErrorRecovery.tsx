'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';

interface ErrorRecoveryProps {
  error: string;
  onRetry?: () => void;
  onRefreshBalance?: () => void;
  onConnectWallet?: () => void;
  showRetry?: boolean;
  showRefreshBalance?: boolean;
  showConnectWallet?: boolean;
}

export function ErrorRecovery({
  error,
  onRetry,
  onRefreshBalance,
  onConnectWallet,
  showRetry = true,
  showRefreshBalance = false,
  showConnectWallet = false,
}: ErrorRecoveryProps) {
  const isNetworkError = error.toLowerCase().includes('network') || 
                        error.toLowerCase().includes('connection') ||
                        error.toLowerCase().includes('fetch');
  const isBalanceError = error.toLowerCase().includes('insufficient') || 
                        error.toLowerCase().includes('balance') ||
                        error.toLowerCase().includes('funds');
  const isWalletError = error.toLowerCase().includes('wallet') || 
                       error.toLowerCase().includes('connect');

  return (
    <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mt-4">
      <div className="flex items-start gap-3">
        <svg className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
        </svg>
        <div className="flex-1">
          <p className="text-sm font-medium text-red-400 mb-1">Error</p>
          <p className="text-sm text-red-300/80 mb-3">{error}</p>
          
          {/* Recovery Actions */}
          <div className="flex flex-wrap gap-2">
            {showRetry && onRetry && (
              <Button
                onClick={onRetry}
                className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-sm px-3 py-1.5"
              >
                Retry
              </Button>
            )}
            {showRefreshBalance && onRefreshBalance && isBalanceError && (
              <Button
                onClick={onRefreshBalance}
                className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-sm px-3 py-1.5"
              >
                Refresh Balance
              </Button>
            )}
            {showConnectWallet && onConnectWallet && isWalletError && (
              <Button
                onClick={onConnectWallet}
                className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-sm px-3 py-1.5"
              >
                Reconnect Wallet
              </Button>
            )}
            {isNetworkError && (
              <a
                href="https://status.solana.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-sm px-3 py-1.5 rounded-lg transition-colors"
              >
                Check Solana Status
              </a>
            )}
            {isBalanceError && (
              <a
                href="https://faucet.solana.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-sm px-3 py-1.5 rounded-lg transition-colors"
              >
                Get Test SOL (Devnet)
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

