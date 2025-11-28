/**
 * Drops Minting Hook
 * Combines drops business logic with candy-machine blockchain operations for minting
 */

'use client';

import { useCallback } from 'react';
import { useDrops } from './use-drops';
import { useCandyMachineBlockchain } from './use-candy-machine-blockchain';
import { dropsService } from '@/lib/drops/drops-service';
import type { MintResult } from '@/types/drops';

export interface UseDropsMintingReturn {
  isMinting: boolean;
  error: string | null;
  transactionStatus: ReturnType<typeof useCandyMachineBlockchain>['transactionStatus'];

  mintFromDrop: (dropId: string) => Promise<MintResult>;
}

/**
 * Hook that combines drops business logic and candy-machine blockchain operations
 * for minting NFTs from drops
 */
export function useDropsMinting(): UseDropsMintingReturn {
  const drops = useDrops();
  const blockchain = useCandyMachineBlockchain();

  const mintFromDrop = useCallback(
    async (dropId: string): Promise<MintResult> => {
      try {
        // Step 1: Get drop and validate
        const drop = await drops.getDrop(dropId);
        if (!drop) {
          throw new Error('Drop not found');
        }

        // Step 2: Check drop status
        const status = drops.getDropStatus(drop);
        if (!status.canMint) {
          throw new Error(status.reason || 'Cannot mint from this drop');
        }

        if (!drop.candy_machine_address) {
          throw new Error('Candy Machine not initialized');
        }

        // Step 3: Get wallet for blockchain operations
        const { getSolanaWallet } = await import('@/lib/candy-machine');
        const { PublicKey } = await import('@solana/web3.js');
        const solana = getSolanaWallet();
        
        if (!solana || !solana.publicKey) {
          throw new Error('No Solana wallet found. Please connect your wallet.');
        }

        // Step 4: Mint from Candy Machine
        const mintResult = await blockchain.mintFromCandyMachine({
          candyMachineAddress: drop.candy_machine_address,
          minter: solana.publicKey,
          collectionUpdateAuthority: solana.publicKey, // TODO: Store this in drop record
        });

        // Step 5: Update database
        await drops.incrementMintedCount(dropId);

        // Step 6: Update transaction status
        drops.setTransactionStatus(blockchain.transactionStatus);

        return {
          success: true,
          mintAddress: mintResult.mintAddress,
          signature: mintResult.signature,
        };
      } catch (err) {
        // Enhanced error handling with user-friendly messages
        let errorMessage = 'Failed to mint NFT';
        let recoverySuggestion = '';

        if (err instanceof Error) {
          const errorStr = err.message.toLowerCase();
          
          // Network errors
          if (errorStr.includes('network') || errorStr.includes('connection') || errorStr.includes('fetch')) {
            errorMessage = 'Network error. Please check your internet connection and try again.';
            recoverySuggestion = 'Make sure you have a stable internet connection.';
          }
          // Insufficient funds
          else if (errorStr.includes('insufficient') || errorStr.includes('balance') || errorStr.includes('funds')) {
            errorMessage = 'Insufficient SOL balance. You need more SOL to complete this transaction.';
            recoverySuggestion = 'Please add more SOL to your wallet and try again.';
          }
          // User rejection
          else if (errorStr.includes('reject') || errorStr.includes('denied') || errorStr.includes('user')) {
            errorMessage = 'Transaction was cancelled.';
            recoverySuggestion = 'Please approve the transaction in your wallet to continue.';
          }
          // Wallet errors
          else if (errorStr.includes('wallet') || errorStr.includes('connect')) {
            errorMessage = 'Wallet connection issue. Please reconnect your wallet.';
            recoverySuggestion = 'Try disconnecting and reconnecting your wallet.';
          }
          // Transaction errors
          else if (errorStr.includes('transaction') || errorStr.includes('signature')) {
            errorMessage = 'Transaction failed. Please try again.';
            recoverySuggestion = 'The transaction may have timed out. Please try again.';
          }
          // Drop status errors
          else if (errorStr.includes('cannot mint') || errorStr.includes('not available') || errorStr.includes('sold out')) {
            errorMessage = err.message;
            recoverySuggestion = 'This drop may have ended or sold out.';
          }
          // Default to original message
          else {
            errorMessage = err.message;
          }
        }

        drops.setTransactionStatus({
          status: 'failed',
          error: errorMessage,
        });
        return {
          success: false,
          error: errorMessage,
        };
      }
    },
    [drops, blockchain]
  );

  return {
    isMinting: blockchain.isProcessing,
    error: drops.error || blockchain.error,
    transactionStatus: blockchain.transactionStatus,
    mintFromDrop,
  };
}

