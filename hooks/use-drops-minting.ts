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
        const errorMessage = err instanceof Error ? err.message : 'Failed to mint NFT';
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

