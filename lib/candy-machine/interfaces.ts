/**
 * Candy Machine Interfaces
 * Clear contracts between drops (business logic) and candy-machine (blockchain)
 */

import type { PublicKey } from '@solana/web3.js';
import type { UploadedAsset } from '../nft/asset-upload-service';

/**
 * Interface for creating a Candy Machine from a drop
 * Used by drops module to request blockchain operations
 */
export interface CreateCandyMachineRequest {
  items: UploadedAsset[];
  priceLamports: number;
  goLiveDate: Date | null;
  endDate: Date | null;
  treasuryWallet: PublicKey;
  creator: PublicKey;
  name: string;
  symbol?: string;
  sellerFeeBasisPoints?: number;
  collectionMetadataUri?: string;
}

/**
 * Response from Candy Machine creation
 */
export interface CreateCandyMachineResponse {
  candyMachineAddress: string;
  collectionAddress: string;
  collectionUpdateAuthority: string;
  signature: string;
}

/**
 * Interface for minting from a Candy Machine
 */
export interface MintFromCandyMachineRequest {
  candyMachineAddress: string;
  minter: PublicKey;
  collectionUpdateAuthority: PublicKey;
}

/**
 * Response from minting
 */
export interface MintFromCandyMachineResponse {
  mintAddress: string;
  signature: string;
  nftAddress: string;
}

/**
 * Progress callback for long-running operations
 */
export interface ProgressCallback {
  (completed: number, total: number): void;
}

