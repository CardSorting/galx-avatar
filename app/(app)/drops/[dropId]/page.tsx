'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useCandyMachine } from '@/hooks/use-candy-machine';
import { useSolanaWallet } from '@/hooks/use-solana-wallet';
import { candyMachineService } from '@/lib/nft/candy-machine-service';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { TransactionStatusDisplay } from '@/components/drops/TransactionStatus';
import { useToast } from '@/lib/stores/ui-store';
import type { NFTDrop, DropStatusInfo } from '@/types/drops';

export default function DropMintPage() {
  const params = useParams();
  const dropId = params.dropId as string;
  const toast = useToast();
  const { isConnected, connect, walletAddress } = useSolanaWallet();
  const { mintFromDrop, isMinting, transactionStatus } = useCandyMachine();

  const [drop, setDrop] = useState<NFTDrop | null>(null);
  const [status, setStatus] = useState<DropStatusInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => {
    const fetchDrop = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await candyMachineService.getDrop(dropId);
        
        if (!data) {
          setError('Drop not found');
          return;
        }

        setDrop(data);
        const dropStatus = candyMachineService.getDropStatus(data);
        setStatus(dropStatus);
      } catch (err) {
        console.error('Failed to fetch drop:', err);
        setError(err instanceof Error ? err.message : 'Failed to load drop');
      } finally {
        setIsLoading(false);
      }
    };

    if (dropId) {
      fetchDrop();
    }
  }, [dropId]);

  // Countdown timer
  useEffect(() => {
    if (!status || !status.timeUntilStart) return;

    const interval = setInterval(() => {
      const remaining = status.timeUntilStart! - (Date.now() - (status.timeUntilStart! % 1000));
      if (remaining > 0) {
        setCountdown(Math.floor(remaining / 1000));
      } else {
        setCountdown(null);
        // Refresh status
        if (drop) {
          const newStatus = candyMachineService.getDropStatus(drop);
          setStatus(newStatus);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [status, drop]);

  const formatCountdown = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m ${secs}s`;
    if (minutes > 0) return `${minutes}m ${secs}s`;
    return `${secs}s`;
  };

  const handleMint = async () => {
    if (!isConnected) {
      try {
        await connect();
      } catch (err) {
        toast.error('Failed to connect wallet');
      }
      return;
    }

    if (!drop) return;

    try {
      const result = await mintFromDrop(drop.id);

      if (result.success) {
        toast.success('NFT minted successfully!');
        // Refresh drop status
        const updatedDrop = await candyMachineService.getDrop(drop.id);
        if (updatedDrop) {
          setDrop(updatedDrop);
          setStatus(candyMachineService.getDropStatus(updatedDrop));
        }
      } else {
        toast.error(result.error || 'Failed to mint NFT');
      }
    } catch (err) {
      console.error('Minting error:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to mint NFT');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner />
      </div>
    );
  }

  if (error || !drop) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl text-center">
        <h1 className="text-2xl font-bold text-white mb-4">Drop Not Found</h1>
        <p className="text-slate-400 mb-6">{error || 'The drop you are looking for does not exist.'}</p>
        <Button onClick={() => window.history.back()}>Go Back</Button>
      </div>
    );
  }

  const progress = drop.supply > 0 ? (drop.minted_count / drop.supply) * 100 : 0;

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Hero Section */}
      <div className="mb-8">
        {drop.image_url && (
          <div className="relative h-64 md:h-96 rounded-2xl overflow-hidden mb-6">
            <img
              src={drop.image_url}
              alt={drop.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
          </div>
        )}

        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-3">{drop.name}</h1>
          {drop.description && (
            <p className="text-lg text-slate-300 max-w-2xl mx-auto">
              {drop.description}
            </p>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/60 rounded-xl p-4">
          <p className="text-xs text-slate-400 mb-1">Supply</p>
          <p className="text-2xl font-bold text-white">
            {drop.supply}
          </p>
        </div>
        <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/60 rounded-xl p-4">
          <p className="text-xs text-slate-400 mb-1">Minted</p>
          <p className="text-2xl font-bold text-white">
            {drop.minted_count}
          </p>
        </div>
        <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/60 rounded-xl p-4">
          <p className="text-xs text-slate-400 mb-1">Remaining</p>
          <p className="text-2xl font-bold text-white">
            {status?.remainingSupply ?? drop.supply - drop.minted_count}
          </p>
        </div>
        <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/60 rounded-xl p-4">
          <p className="text-xs text-slate-400 mb-1">Price</p>
          <p className="text-2xl font-bold text-white">
            {drop.price_sol === 0 ? 'Free' : `${drop.price_sol} SOL`}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/60 rounded-xl p-6 mb-8">
        <div className="flex justify-between text-sm text-slate-400 mb-2">
          <span>Minting Progress</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="w-full h-3 bg-slate-700/50 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#9945FF] to-[#14F195] transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Mint Section */}
      <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/60 rounded-xl p-8 text-center">
        {status && (
          <>
            {status.status === 'upcoming' && countdown !== null && (
              <div className="mb-6">
                <p className="text-slate-400 mb-2">Drop starts in:</p>
                <p className="text-3xl font-bold text-white mb-4">
                  {formatCountdown(countdown)}
                </p>
              </div>
            )}

            {status.status === 'active' && status.canMint ? (
              <>
                {/* Transaction Status */}
                {transactionStatus && (
                  <div className="mb-6">
                    <TransactionStatusDisplay
                      status={transactionStatus}
                      network={(process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet') as 'devnet' | 'mainnet-beta'}
                    />
                  </div>
                )}

                {!isConnected ? (
                  <div>
                    <p className="text-slate-400 mb-4">
                      Connect your Solana wallet to mint
                    </p>
                    <Button
                      onClick={connect}
                      className="bg-gradient-to-r from-[#9945FF] to-[#14F195] hover:from-[#7A35CC] hover:to-[#11C177] px-8 py-3 text-lg"
                    >
                      Connect Wallet
                    </Button>
                  </div>
                ) : (
                  <div>
                    <p className="text-slate-400 mb-2">
                      Connected: {walletAddress?.slice(0, 4)}...{walletAddress?.slice(-4)}
                    </p>
                    <Button
                      onClick={handleMint}
                      disabled={isMinting || status.remainingSupply <= 0}
                      className="bg-gradient-to-r from-[#9945FF] to-[#14F195] hover:from-[#7A35CC] hover:to-[#11C177] px-8 py-3 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isMinting ? 'Minting...' : `Mint NFT (${drop.price_sol === 0 ? 'Free' : `${drop.price_sol} SOL`})`}
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div>
                <p className="text-slate-400 mb-4">
                  {status.reason || 'Minting is not available'}
                </p>
                {status.status === 'sold_out' && (
                  <p className="text-lg font-semibold text-white">
                    All NFTs have been minted!
                  </p>
                )}
              </div>
            )}
          </>
        )}

        {/* Dates */}
        {(drop.start_date || drop.end_date) && (
          <div className="mt-8 pt-6 border-t border-slate-700/60 text-sm text-slate-400">
            {drop.start_date && (
              <p className="mb-1">
                Starts: <span className="text-slate-300">{new Date(drop.start_date).toLocaleString()}</span>
              </p>
            )}
            {drop.end_date && (
              <p>
                Ends: <span className="text-slate-300">{new Date(drop.end_date).toLocaleString()}</span>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

