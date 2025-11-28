/**
 * Candy Machine Hook (Legacy/Convenience Wrapper)
 * 
 * This hook maintains backward compatibility by wrapping the new separated hooks.
 * For new code, prefer using:
 * - useDrops() - for drop business logic
 * - useDropsCreation() - for creating drops
 * - useDropsMinting() - for minting from drops
 * - useCandyMachineBlockchain() - for blockchain operations only
 * 
 * @deprecated Consider migrating to the separated hooks for better separation of concerns
 */

'use client';

import { useDrops } from './use-drops';
import { useDropsCreation } from './use-drops-creation';
import { useDropsMinting } from './use-drops-minting';
import type { CreateDropParams, MintResult, DropStatusInfo, NFTDrop } from '@/types/drops';
import type { DropCreationProgress, TransactionStatus } from './use-drops';

export interface UseCandyMachineReturn {
  isCreating: boolean;
  isMinting: boolean;
  error: string | null;
  creationProgress: DropCreationProgress | null;
  transactionStatus: TransactionStatus | null;
  createDrop: (params: CreateDropParams) => Promise<{ success: boolean; drop?: NFTDrop; error?: string }>;
  mintFromDrop: (dropId: string) => Promise<MintResult>;
  getDropStatus: (drop: NFTDrop) => Promise<DropStatusInfo>;
}

/**
 * @deprecated Use useDropsCreation() and useDropsMinting() instead
 * Legacy hook for backward compatibility
 */
export function useCandyMachine(): UseCandyMachineReturn {
  const drops = useDrops();
  const creation = useDropsCreation();
  const minting = useDropsMinting();

  return {
    isCreating: creation.isCreating,
    isMinting: minting.isMinting,
    error: drops.error || creation.error || minting.error,
    creationProgress: drops.creationProgress,
    transactionStatus: drops.transactionStatus || creation.transactionStatus || minting.transactionStatus,
    createDrop: creation.createDrop,
    mintFromDrop: minting.mintFromDrop,
    getDropStatus: (drop: NFTDrop) => Promise.resolve(drops.getDropStatus(drop)),
  };
}

// Re-export types for backward compatibility
export type { DropCreationProgress, TransactionStatus } from './use-drops';
