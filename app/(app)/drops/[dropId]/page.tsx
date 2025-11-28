'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useDropsMinting } from '@/hooks/use-drops-minting';
import { useSolanaWallet } from '@/hooks/use-solana-wallet';
import { useCandyMachineState } from '@/hooks/use-candy-machine-state';
import { dropsService } from '@/lib/drops';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { TransactionStatusDisplay } from '@/components/drops/TransactionStatus';
import { TransactionPreviewModal } from '@/components/drops/TransactionPreviewModal';
import { MintSuccessCelebration } from '@/components/drops/MintSuccessCelebration';
import { ErrorRecovery } from '@/components/drops/ErrorRecovery';
import { useToast } from '@/lib/stores/ui-store';
import type { NFTDrop, DropStatusInfo } from '@/types/drops';

export default function DropMintPage() {
  const params = useParams();
  const dropId = params.dropId as string;
  const toast = useToast();
  const { isConnected, connect, walletAddress, balance, isCheckingBalance, refreshBalance } = useSolanaWallet();
  const { mintFromDrop, isMinting, transactionStatus, error: mintError } = useDropsMinting();

  const [drop, setDrop] = useState<NFTDrop | null>(null);
  const [status, setStatus] = useState<DropStatusInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [mintResult, setMintResult] = useState<{ mintAddress?: string; signature?: string } | null>(null);
  const [mintStage, setMintStage] = useState<'idle' | 'validating' | 'preparing' | 'signing' | 'submitting' | 'confirming'>('idle');
  const [balanceUpdated, setBalanceUpdated] = useState(false);
  const [blockchainMintedCount, setBlockchainMintedCount] = useState<number | null>(null);
  const [lastCountChange, setLastCountChange] = useState<Date | null>(null);
  const [optimisticMintedCount, setOptimisticMintedCount] = useState<number | null>(null); // For optimistic updates

  // Real-time Candy Machine state polling (only if CM address exists)
  const {
    state: cmState,
    isLoading: isPollingState,
    error: pollingError,
    lastUpdated: stateLastUpdated,
  } = useCandyMachineState({
    candyMachineAddress: drop?.candy_machine_address || null,
    enabled: !!drop?.candy_machine_address && status?.status === 'active',
    pollingInterval: 10000, // Poll every 10 seconds
    onStateChange: (newState) => {
      // Update blockchain minted count
      if (blockchainMintedCount !== null && newState.itemsMinted > blockchainMintedCount) {
        // Count increased - show activity indicator
        setLastCountChange(new Date());
      }
      setBlockchainMintedCount(newState.itemsMinted);
      
      // Optionally sync with database if there's a significant difference
      if (drop && Math.abs(newState.itemsMinted - drop.minted_count) > 2) {
        // If difference is more than 2, sync with database
        // This can be done in the background
        console.log(`Blockchain count (${newState.itemsMinted}) differs from DB (${drop.minted_count})`);
      }
    },
  });

  useEffect(() => {
    const fetchDrop = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await dropsService.getDrop(dropId);
        
        if (!data) {
          setError('Drop not found');
          return;
        }

        setDrop(data);
        const dropStatus = dropsService.getDropStatus(data);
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
          const newStatus = dropsService.getDropStatus(drop);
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

  // Calculate costs and validation
  const price = drop?.price_sol || 0;
  const estimatedFee = 0.000005;
  const totalCost = price + estimatedFee;
  const hasEnoughBalance = balance !== null && balance >= totalCost;

  // Use optimistic count if minting, then blockchain count, then database count
  const displayedMintedCount = optimisticMintedCount !== null
    ? optimisticMintedCount
    : blockchainMintedCount !== null 
    ? blockchainMintedCount 
    : (drop?.minted_count || 0);
  
  const remainingSupply = drop ? drop.supply - displayedMintedCount : 0;
  const progress = drop && drop.supply > 0 ? (displayedMintedCount / drop.supply) * 100 : 0;

  // Show live activity indicator if count changed recently (within last 30 seconds)
  const showLiveActivity = lastCountChange && 
    (Date.now() - lastCountChange.getTime()) < 30000;

  // Pre-validation
  const canMint = useMemo(() => {
    if (!drop || !status) return false;
    if (!status.canMint) return false;
    if (remainingSupply <= 0) return false;
    if (isMinting) return false;
    if (isConnected && balance !== null && !hasEnoughBalance && price > 0) return false;
    return true;
  }, [drop, status, isMinting, isConnected, balance, hasEnoughBalance, price, remainingSupply]);

  // Auto-connect on mount if wallet was previously connected
  useEffect(() => {
    const autoConnect = async () => {
      // Check if wallet extension is available and was previously connected
      const solana = (window as any).solana || (window as any).phantom?.solana || (window as any).braveSolana;
      
      if (solana) {
        // If wallet is already connected (detected by extension), no need to reconnect
        if (solana.isConnected && solana.publicKey) {
          return; // Already connected
        }
        
        // Try to auto-connect if user previously connected
        const lastWallet = localStorage.getItem('lastConnectedWallet');
        if (lastWallet && !isConnected) {
          try {
            // Only auto-connect if wallet extension supports it and user hasn't explicitly disconnected
            const autoConnectEnabled = localStorage.getItem('walletAutoConnect') !== 'false';
            if (autoConnectEnabled) {
              await connect();
            }
          } catch (err) {
            // Silent fail for auto-connect - user can manually connect
            console.debug('Auto-connect failed (expected if user rejected):', err);
          }
        }
      }
    };

    // Small delay to ensure wallet extension is loaded
    const timer = setTimeout(autoConnect, 100);
    return () => clearTimeout(timer);
  }, [isConnected, connect]);

  // Store wallet address when connected
  useEffect(() => {
    if (isConnected && walletAddress) {
      localStorage.setItem('lastConnectedWallet', walletAddress);
    }
  }, [isConnected, walletAddress]);

  // Visual feedback when balance updates
  useEffect(() => {
    if (balance !== null && !isCheckingBalance) {
      setBalanceUpdated(true);
      const timer = setTimeout(() => setBalanceUpdated(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [balance, isCheckingBalance]);

  // Handle manual balance refresh with visual feedback
  const handleRefreshBalance = async () => {
    try {
      await refreshBalance();
      toast.success('Balance updated');
    } catch (err) {
      toast.error('Failed to refresh balance');
    }
  };

  const handleMint = async () => {
    if (!drop) return;

    setError(null);

    // Auto-connect if needed, then continue
    if (!isConnected) {
      try {
        setMintStage('validating');
        await connect();
        // Continue to mint automatically after connection
      } catch (err) {
        toast.error('Failed to connect wallet. Please try again.');
        setMintStage('idle');
        return;
      }
    }

    // Pre-validation
    if (!canMint) {
      if (balance !== null && !hasEnoughBalance && price > 0) {
        toast.error(`Insufficient balance. You need ${totalCost.toFixed(6)} SOL but only have ${balance.toFixed(4)} SOL.`);
      } else if (!status?.canMint) {
        toast.error(status?.reason || 'Cannot mint from this drop');
      }
      setMintStage('idle');
      return;
    }

    // Show preview modal for paid drops
    if (price > 0) {
      setShowPreview(true);
      setMintStage('idle');
      return;
    }

    // For free drops, proceed directly
    await executeMint();
  };

  const executeMint = async () => {
    if (!drop) return;

    // Optimistic update: increment count immediately
    const currentCount = blockchainMintedCount !== null 
      ? blockchainMintedCount 
      : (drop.minted_count || 0);
    const optimisticCount = currentCount + 1;
    setOptimisticMintedCount(optimisticCount);

    try {
      setMintStage('preparing');
      setShowPreview(false);

      setMintStage('signing');
      const result = await mintFromDrop(drop.id);

      if (result.success) {
        setMintStage('confirming');
        setMintResult({
          mintAddress: result.mintAddress,
          signature: transactionStatus?.signature,
        });
        
        // Refresh drop status (this will sync the optimistic update)
        const updatedDrop = await dropsService.getDrop(drop.id);
        if (updatedDrop) {
          setDrop(updatedDrop);
          setStatus(dropsService.getDropStatus(updatedDrop));
          // Clear optimistic count as we now have the real value
          setOptimisticMintedCount(null);
          // Also update blockchain count if available
          if (blockchainMintedCount !== null) {
            setBlockchainMintedCount(updatedDrop.minted_count);
            setLastCountChange(new Date());
          }
        }

        // Show success celebration
        setShowSuccess(true);
        setMintStage('idle');
      } else {
        // Rollback optimistic update on failure
        setOptimisticMintedCount(null);
        toast.error(result.error || 'Failed to mint NFT');
        setMintStage('idle');
      }
    } catch (err) {
      // Rollback optimistic update on error
      setOptimisticMintedCount(null);
      console.error('Minting error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to mint NFT';
      toast.error(errorMessage);
      setMintStage('idle');
    }
  };

  const handleConfirmMint = () => {
    executeMint();
  };

  const handleMintAnother = () => {
    setShowSuccess(false);
    setMintResult(null);
    if (drop && status?.canMint && status.remainingSupply > 0) {
      handleMint();
    }
  };

  const getMintButtonText = () => {
    // Show loading states with descriptive messages
    if (isMinting || mintStage !== 'idle') {
      switch (mintStage) {
        case 'validating':
          return 'Validating...';
        case 'preparing':
          return 'Preparing transaction...';
        case 'signing':
          return 'Approve in wallet';
        case 'submitting':
          return 'Submitting transaction...';
        case 'confirming':
          return 'Confirming on blockchain...';
        default:
          return 'Processing...';
      }
    }
    
    // Show "Connect & Mint" when not connected
    if (!isConnected) {
      return 'Connect & Mint';
    }
    
    // Show mint button with price
    if (price === 0) {
      return 'Mint NFT (Free)';
    }
    
    // Show total cost if balance is known
    if (balance !== null && totalCost > 0) {
      return `Mint for ${totalCost.toFixed(6)} SOL`;
    }
    
    return `Mint NFT (${price} SOL)`;
  };

  const getLoadingMessage = () => {
    if (!isMinting && mintStage === 'idle') return null;
    
    switch (mintStage) {
      case 'validating':
        return 'Checking drop status and your wallet...';
      case 'preparing':
        return 'Preparing your transaction...';
      case 'signing':
        return 'Please approve the transaction in your wallet';
      case 'submitting':
        return 'Submitting transaction to the blockchain...';
      case 'confirming':
        return 'Waiting for blockchain confirmation (this may take a moment)...';
      default:
        return 'Processing your mint...';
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
        <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/60 rounded-xl p-4 relative">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs text-slate-400">Minted</p>
            {showLiveActivity && (
              <span className="flex items-center gap-1 text-xs text-green-400 animate-pulse">
                <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                Live
              </span>
            )}
            {isPollingState && !showLiveActivity && (
              <span className="w-2 h-2 bg-slate-500 rounded-full animate-pulse"></span>
            )}
          </div>
          <p className="text-2xl font-bold text-white flex items-center gap-2">
            {displayedMintedCount}
            {optimisticMintedCount !== null && (
              <span className="text-xs text-green-400 animate-pulse" title="Optimistic update - confirming...">
                ⚡
              </span>
            )}
            {blockchainMintedCount !== null && blockchainMintedCount !== drop.minted_count && optimisticMintedCount === null && (
              <span className="text-sm text-slate-400 ml-2">
                (DB: {drop.minted_count})
              </span>
            )}
          </p>
        </div>
        <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/60 rounded-xl p-4">
          <p className="text-xs text-slate-400 mb-1">Remaining</p>
          <p className="text-2xl font-bold text-white">
            {Math.max(0, remainingSupply)}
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
        <div className="flex justify-between items-center text-sm mb-2">
          <span className="text-slate-400">Minting Progress</span>
          <div className="flex items-center gap-2">
            <span className="text-slate-400">{Math.round(progress)}%</span>
            {showLiveActivity && (
              <span className="flex items-center gap-1 text-xs text-green-400">
                <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                Active
              </span>
            )}
          </div>
        </div>
        <div className="w-full h-3 bg-slate-700/50 rounded-full overflow-hidden relative">
          <div
            className={`h-full bg-gradient-to-r from-[#9945FF] to-[#14F195] transition-all duration-500 ${
              showLiveActivity ? 'animate-pulse' : ''
            }`}
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-slate-500 mt-2">
          <span>{displayedMintedCount} / {drop.supply} minted</span>
          <span>{Math.max(0, remainingSupply)} remaining</span>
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
                {transactionStatus && transactionStatus.status !== 'confirmed' && (
                  <div className="mb-6">
                    <TransactionStatusDisplay
                      status={transactionStatus}
                      network={(process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet') as 'devnet' | 'mainnet-beta'}
                    />
                  </div>
                )}

                {/* Wallet Connection & Balance */}
                {!isConnected ? (
                  <div>
                    <p className="text-slate-400 mb-4">
                      Connect your Solana wallet to mint
                    </p>
                    <Button
                      onClick={handleMint}
                      className="bg-gradient-to-r from-[#9945FF] to-[#14F195] hover:from-[#7A35CC] hover:to-[#11C177] px-8 py-3 text-lg"
                    >
                      Connect Wallet & Mint
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Wallet Info */}
                    <div className="bg-slate-700/30 rounded-lg p-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm text-slate-400">Wallet</span>
                        <span className="text-sm text-white font-mono">
                          {walletAddress?.slice(0, 4)}...{walletAddress?.slice(-4)}
                        </span>
                      </div>
                      {balance !== null && (
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-slate-400">Balance</span>
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-semibold ${
                              hasEnoughBalance || price === 0 ? 'text-green-400' : 'text-red-400'
                            }`}>
                              {isCheckingBalance ? (
                                <span className="flex items-center gap-2">
                                  <LoadingSpinner size="sm" />
                                  Checking...
                                </span>
                              ) : (
                                `${balance.toFixed(4)} SOL`
                              )}
                            </span>
                            {!isCheckingBalance && (
                              <button
                                onClick={handleRefreshBalance}
                                className={`text-xs transition-all ${
                                  balanceUpdated 
                                    ? 'text-green-400 scale-110' 
                                    : 'text-slate-500 hover:text-slate-400'
                                }`}
                                title="Refresh balance"
                              >
                                <svg 
                                  className={`w-4 h-4 transition-transform ${
                                    balanceUpdated ? 'rotate-180' : ''
                                  }`}
                                  fill="none" 
                                  stroke="currentColor" 
                                  viewBox="0 0 24 24"
                                >
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                      {price > 0 && balance !== null && (
                        <div className="mt-2 pt-2 border-t border-slate-600">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-slate-400">Total Cost</span>
                            <span className={`text-sm font-bold ${
                              hasEnoughBalance ? 'text-white' : 'text-red-400'
                            }`}>
                              {totalCost.toFixed(6)} SOL
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Insufficient Balance Warning */}
                    {price > 0 && balance !== null && !hasEnoughBalance && (
                      <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
                        <div className="flex items-start gap-3">
                          <svg className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-yellow-400 mb-1">
                              Insufficient Balance
                            </p>
                            <p className="text-xs text-yellow-300/80 mb-2">
                              You need {totalCost.toFixed(6)} SOL but only have {balance.toFixed(4)} SOL.
                            </p>
                            <div className="flex gap-2">
                              <button
                                onClick={handleRefreshBalance}
                                className="text-xs text-yellow-300 hover:text-yellow-200 underline"
                              >
                                Refresh Balance
                              </button>
                              {(process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet') === 'devnet' && (
                                <a
                                  href="https://faucet.solana.com"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-yellow-300 hover:text-yellow-200 underline"
                                >
                                  Get Test SOL
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Error Recovery */}
                    {mintError && (
                      <ErrorRecovery
                        error={mintError}
                        onRetry={handleMint}
                        onRefreshBalance={handleRefreshBalance}
                        onConnectWallet={connect}
                        showRetry={true}
                        showRefreshBalance={isConnected}
                        showConnectWallet={!isConnected}
                      />
                    )}

                    {/* Mint Button with Loading Indicator */}
                    <div className="space-y-2">
                      <Button
                        onClick={handleMint}
                        disabled={!canMint || mintStage !== 'idle'}
                        className="w-full bg-gradient-to-r from-[#9945FF] to-[#14F195] hover:from-[#7A35CC] hover:to-[#11C177] px-8 py-3 text-lg disabled:opacity-50 disabled:cursor-not-allowed relative"
                      >
                        {isMinting || mintStage !== 'idle' ? (
                          <div className="flex items-center justify-center gap-2">
                            <LoadingSpinner size="sm" />
                            <span>{getMintButtonText()}</span>
                          </div>
                        ) : (
                          getMintButtonText()
                        )}
                      </Button>
                      
                      {/* Loading Stage Indicator */}
                      {getLoadingMessage() && (
                        <div className="text-xs text-slate-400 text-center space-y-1">
                          <p className="text-slate-500">{getLoadingMessage()}</p>
                        </div>
                      )}
                    </div>

                    {/* Disabled Reason Tooltip */}
                    {!canMint && !isMinting && mintStage === 'idle' && (
                      <p className="text-xs text-slate-500 text-center">
                        {status.remainingSupply <= 0
                          ? 'All NFTs have been minted'
                          : balance !== null && !hasEnoughBalance && price > 0
                          ? 'Insufficient balance'
                          : status.reason || 'Cannot mint at this time'}
                      </p>
                    )}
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

      {/* Transaction Preview Modal */}
      {drop && (
        <TransactionPreviewModal
          isOpen={showPreview}
          onClose={() => {
            setShowPreview(false);
            setMintStage('idle');
          }}
          onConfirm={handleConfirmMint}
          drop={drop}
          walletAddress={walletAddress}
          balance={balance}
          isConfirming={mintStage !== 'idle'}
        />
      )}

      {/* Success Celebration */}
      {drop && (
        <MintSuccessCelebration
          isOpen={showSuccess}
          onClose={() => {
            setShowSuccess(false);
            setMintResult(null);
          }}
          dropName={drop.name}
          dropImage={drop.image_url}
          mintAddress={mintResult?.mintAddress}
          signature={mintResult?.signature}
          onMintAnother={
            status?.canMint && status.remainingSupply > 0
              ? handleMintAnother
              : undefined
          }
        />
      )}
    </div>
  );
}

