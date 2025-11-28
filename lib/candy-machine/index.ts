/**
 * Candy Machine Module
 * Blockchain operations for Candy Machine V3
 * Separated from drops business logic
 */

export { createAssetUploadService, AssetUploadService } from '../nft/asset-upload-service';
export { createCandyMachineV3, addItemsToCandyMachine } from '../nft/candy-machine-creator';
export { getSolanaWallet, createSolanaConnection, initializeMetaplexWithWallet, ensureWalletConnected } from '../nft/metaplex-helpers';
export { fetchCandyMachineState, fetchCandyMachineMintedCount } from './candy-machine-state';

// Re-export types
export type { UploadedAsset, BatchUploadResult } from '../nft/asset-upload-service';
export type { CreateCandyMachineParams, CandyMachineCreationResult } from '../nft/candy-machine-creator';
export type { CandyMachineState } from './candy-machine-state';

