'use client';

import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import type { NFTDrop } from '@/types/drops';

interface TransactionPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  drop: NFTDrop;
  walletAddress: string | null;
  balance: number | null;
  isConfirming?: boolean;
}

export function TransactionPreviewModal({
  isOpen,
  onClose,
  onConfirm,
  drop,
  walletAddress,
  balance,
  isConfirming = false,
}: TransactionPreviewModalProps) {
  const price = drop.price_sol || 0;
  const estimatedFee = 0.000005; // Estimated transaction fee
  const totalCost = price + estimatedFee;
  const hasEnoughBalance = balance !== null && balance >= totalCost;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Transaction Preview">
      <div className="p-6 space-y-6">
        {/* Drop Info */}
        <div className="bg-slate-800/50 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-white mb-2">{drop.name}</h3>
          {drop.description && (
            <p className="text-sm text-slate-400 mb-4">{drop.description}</p>
          )}
          {drop.image_url && (
            <div className="w-full h-48 rounded-lg overflow-hidden mb-4">
              <img
                src={drop.image_url}
                alt={drop.name}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Cost Breakdown */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">
            Cost Breakdown
          </h4>
          <div className="bg-slate-800/50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">NFT Price</span>
              <span className="text-white font-medium">
                {price === 0 ? 'Free' : `${price} SOL`}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Network Fee</span>
              <span className="text-white font-medium">~{estimatedFee} SOL</span>
            </div>
            <div className="border-t border-slate-700 pt-2 mt-2 flex justify-between">
              <span className="text-white font-semibold">Total</span>
              <span className="text-white font-bold text-lg">
                {totalCost.toFixed(6)} SOL
              </span>
            </div>
          </div>
        </div>

        {/* Wallet Info */}
        {walletAddress && (
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">
              Wallet
            </h4>
            <div className="bg-slate-800/50 rounded-lg p-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-slate-400">Address</span>
                <span className="text-sm text-white font-mono">
                  {walletAddress.slice(0, 4)}...{walletAddress.slice(-4)}
                </span>
              </div>
              {balance !== null && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-400">Balance</span>
                  <span className={`text-sm font-medium ${
                    hasEnoughBalance ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {balance.toFixed(4)} SOL
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Warning if insufficient balance */}
        {!hasEnoughBalance && balance !== null && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div>
                <p className="text-sm font-medium text-yellow-400 mb-1">
                  Insufficient Balance
                </p>
                <p className="text-xs text-yellow-300/80">
                  You need {totalCost.toFixed(6)} SOL but only have {balance.toFixed(4)} SOL.
                  Please add more SOL to your wallet.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-4">
          <Button
            onClick={onClose}
            disabled={isConfirming}
            className="flex-1 bg-slate-700 hover:bg-slate-600 text-white"
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isConfirming || !hasEnoughBalance}
            className="flex-1 bg-gradient-to-r from-[#9945FF] to-[#14F195] hover:from-[#7A35CC] hover:to-[#11C177] text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isConfirming ? 'Confirming...' : 'Confirm & Mint'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

