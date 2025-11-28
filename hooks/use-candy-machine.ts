/**
 * @deprecated This hook is deprecated and will be removed in a future version.
 * 
 * All functionality has been migrated to modern separated hooks:
 * - useDrops() - for drop business logic
 * - useDropsCreation() - for creating drops
 * - useDropsMinting() - for minting from drops
 * - useCandyMachineBlockchain() - for blockchain operations only
 * 
 * Please migrate to the new hooks for better separation of concerns and clarity.
 * This wrapper is maintained only for backward compatibility with legacy code.
 */

'use client';

import { useDrops } from './use-drops';
import { useDropsCreation } from './use-drops-creation';
import { useDropsMinting } from './use-drops-minting';
import type { CreateDropParams, MintResult, DropStatusInfo, NFTDrop } from '@/types/drops';
import type { DropCreationProgress, TransactionStatus } from './use-drops';

/**
 * @deprecated Use useDropsCreation() and useDropsMinting() instead
 */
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
 * @deprecated Legacy wrapper hook. Use useDropsCreation() and useDropsMinting() instead.
 * 
 * This hook is maintained for backward compatibility only.
 * All new code should use the modern separated hooks for better clarity and maintainability.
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

// Re-export types for backward compatibility only
export type { DropCreationProgress, TransactionStatus } from './use-drops';
