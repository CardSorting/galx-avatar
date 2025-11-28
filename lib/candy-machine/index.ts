/**
 * Candy Machine Module
 * Blockchain operations for Candy Machine V3
 * Separated from drops business logic
 */

export { createAssetUploadService, AssetUploadService } from '../nft/asset-upload-service';
export { createCandyMachineV3, addItemsToCandyMachine } from '../nft/candy-machine-creator';
export { createCandyMachineBlockchainService, CandyMachineBlockchainService } from '../nft/candy-machine-blockchain-service';
export { getSolanaWallet, createSolanaConnection, initializeMetaplexWithWallet, ensureWalletConnected } from '../nft/metaplex-helpers';

// Re-export types
export type { UploadedAsset, BatchUploadResult } from '../nft/asset-upload-service';
export type { CreateCandyMachineParams, CandyMachineCreationResult } from '../nft/candy-machine-creator';
export type { CandyMachineCreateParams as BlockchainCandyMachineCreateParams, CandyMachineCreationResult as BlockchainCandyMachineCreationResult } from '../nft/candy-machine-blockchain-service';

