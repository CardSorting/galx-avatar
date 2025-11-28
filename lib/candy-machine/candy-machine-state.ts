/**
 * Candy Machine State Fetcher
 * Fetches real-time state from blockchain (read-only, no wallet required)
 */

import { Connection, PublicKey } from '@solana/web3.js';
import { Metaplex } from '@metaplex-foundation/js';
import { createSolanaConnection } from '../nft/metaplex-helpers';

export interface CandyMachineState {
  itemsAvailable: number;
  itemsLoaded: number;
  itemsMinted: number;
  itemsRemaining: number;
  isFullyLoaded: boolean;
  isFullyMinted: boolean;
}

/**
 * Create a read-only Metaplex instance (no wallet required)
 */
function createReadOnlyMetaplex(): Metaplex {
  const connection = createSolanaConnection();
  
  // Create read-only Metaplex instance (no identity driver, no storage needed for reads)
  return Metaplex.make(connection);
}

/**
 * Helper to safely convert BigNumber or number to number
 */
function toNumber(value: any): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return value;
  if (typeof value === 'object' && 'toNumber' in value) {
    return value.toNumber();
  }
  return 0;
}

/**
 * Fetch Candy Machine state from blockchain
 * This is a read-only operation and doesn't require a wallet connection
 */
export async function fetchCandyMachineState(
  candyMachineAddress: string
): Promise<CandyMachineState> {
  try {
    const metaplex = createReadOnlyMetaplex();
    const publicKey = new PublicKey(candyMachineAddress);

    // Fetch Candy Machine account
    const candyMachine = await metaplex
      .candyMachines()
      .findByAddress({ address: publicKey });

    // Extract state information - handle both BigNumber and number types
    const itemsAvailable = toNumber(candyMachine.itemsAvailable);
    const itemsLoaded = toNumber(candyMachine.itemsLoaded);
    
    // For Candy Machine V3, the minted count is not directly exposed
    // We'll use itemsLoaded as a reasonable approximation for the minimum minted count
    // For more accurate counts, we should rely on database tracking
    // and only use blockchain data for validation
    
    // Try to access itemsMinted if it exists on the object
    let itemsMinted = itemsLoaded; // Default fallback
    
    // Check various possible properties where minted count might be stored
    const candyMachineAny = candyMachine as any;
    if (candyMachineAny.itemsMinted !== undefined) {
      itemsMinted = toNumber(candyMachineAny.itemsMinted);
    } else if (candyMachineAny.itemsRemaining !== undefined) {
      const itemsRemaining = toNumber(candyMachineAny.itemsRemaining);
      itemsMinted = Math.max(0, itemsAvailable - itemsRemaining);
    }
    
    const itemsRemaining = Math.max(0, itemsAvailable - itemsMinted);
    
    return {
      itemsAvailable,
      itemsLoaded,
      itemsMinted,
      itemsRemaining,
      isFullyLoaded: itemsLoaded >= itemsAvailable,
      isFullyMinted: itemsMinted >= itemsAvailable,
    };
  } catch (error) {
    console.error('Failed to fetch Candy Machine state:', error);
    throw new Error(
      `Failed to fetch Candy Machine state: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Fetch only the minted count from Candy Machine
 * Lighter version for polling
 */
export async function fetchCandyMachineMintedCount(
  candyMachineAddress: string
): Promise<number> {
  const state = await fetchCandyMachineState(candyMachineAddress);
  return state.itemsMinted;
}
