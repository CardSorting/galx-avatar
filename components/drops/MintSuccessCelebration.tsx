'use client';

import React, { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

interface MintSuccessCelebrationProps {
  isOpen: boolean;
  onClose: () => void;
  dropName: string;
  dropImage?: string | null;
  mintAddress?: string;
  signature?: string;
  onMintAnother?: () => void;
}

export function MintSuccessCelebration({
  isOpen,
  onClose,
  dropName,
  dropImage,
  mintAddress,
  signature,
  onMintAnother,
}: MintSuccessCelebrationProps) {
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShowConfetti(true);
      // Trigger confetti effect
      const triggerConfetti = () => {
        // Add CSS animation if not already added
        if (!document.getElementById('confetti-styles')) {
          const style = document.createElement('style');
          style.id = 'confetti-styles';
          style.textContent = `
            @keyframes confetti-fall {
              to {
                transform: translateY(100vh) rotate(360deg);
                opacity: 0;
              }
            }
          `;
          document.head.appendChild(style);
        }

        // Simple confetti effect using CSS
        const confetti = document.createElement('div');
        confetti.className = 'fixed inset-0 pointer-events-none z-[200]';
        confetti.innerHTML = Array.from({ length: 50 }, (_, i) => {
          const colors = ['#9945FF', '#14F195', '#FFD700', '#FF6B6B', '#4ECDC4'];
          const color = colors[Math.floor(Math.random() * colors.length)];
          const left = Math.random() * 100;
          const delay = Math.random() * 2;
          const duration = 2 + Math.random() * 2;
          return `
            <div style="
              position: absolute;
              left: ${left}%;
              top: -10px;
              width: 10px;
              height: 10px;
              background: ${color};
              border-radius: 50%;
              animation: confetti-fall ${duration}s ${delay}s linear forwards;
            "></div>
          `;
        }).join('');
        document.body.appendChild(confetti);
        setTimeout(() => confetti.remove(), 5000);
      };
      triggerConfetti();
    }
  }, [isOpen]);

  const network = (process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet') as 'devnet' | 'mainnet-beta';
  const explorerUrl = signature
    ? `https://solscan.io/tx/${signature}${network === 'devnet' ? '?cluster=devnet' : ''}`
    : null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="">
        <div className="p-6 text-center space-y-6">
          {/* Success Icon */}
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-r from-[#9945FF] to-[#14F195] flex items-center justify-center animate-scale-in">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>

          {/* Success Message */}
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">
              🎉 Successfully Minted!
            </h2>
            <p className="text-slate-300">
              Your NFT from <span className="font-semibold text-white">{dropName}</span> has been minted!
            </p>
          </div>

          {/* NFT Preview */}
          {dropImage && (
            <div className="flex justify-center">
              <div className="w-48 h-48 rounded-xl overflow-hidden border-2 border-[#9945FF] shadow-lg">
                <img
                  src={dropImage}
                  alt={dropName}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}

          {/* Transaction Links */}
          <div className="space-y-3">
            {explorerUrl && (
              <a
                href={explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full"
              >
                <Button className="w-full bg-slate-700 hover:bg-slate-600 text-white">
                  View Transaction on Solscan
                </Button>
              </a>
            )}
            {mintAddress && (
              <a
                href={`https://solscan.io/token/${mintAddress}${network === 'devnet' ? '?cluster=devnet' : ''}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full"
              >
                <Button className="w-full bg-slate-700 hover:bg-slate-600 text-white">
                  View NFT on Solscan
                </Button>
              </a>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            {onMintAnother && (
              <Button
                onClick={onMintAnother}
                className="flex-1 bg-gradient-to-r from-[#9945FF] to-[#14F195] hover:from-[#7A35CC] hover:to-[#11C177] text-white"
              >
                Mint Another
              </Button>
            )}
            <Button
              onClick={onClose}
              className="flex-1 bg-slate-700 hover:bg-slate-600 text-white"
            >
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

