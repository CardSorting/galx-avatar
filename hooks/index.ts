/**
 * Barrel export for custom hooks
 */
export { useAvatarStudio } from './use-avatar-studio';
export { useAvatars } from './use-avatars';
export { useCollections } from './use-collections';
export { useCollection } from './use-collection';
export { useCollectionAvatars } from './use-collection-avatars';
export { useBulkOperations } from './use-bulk-operations';
export type { BulkOperationState, OperationProgress as BulkOperationProgress } from './use-bulk-operations';
export { useSelection } from './use-selection';
export type { UseSelectionReturn } from './use-selection';
export { useVaultFilters } from './use-vault-filters';
export type { PrivacyFilter, ViewMode, CollectionSortOptions, AvatarSortOptions, UseVaultFiltersReturn } from './use-vault-filters';
export { useCollectionOperations } from './use-collection-operations';
export { useDragAndDrop } from './use-drag-and-drop';
export { useCollectionFilters } from './use-collection-filters';
export type { CollectionAvatarSortBy, SortOrder } from './use-collection-filters';
export { useDebounce } from './use-debounce';
export { useSolanaWallet } from './use-solana-wallet';
export type { UseSolanaWalletReturn } from './use-solana-wallet';
export { useSolanaNFT } from './use-solana-nft';
export type { UseSolanaNFTReturn } from './use-solana-nft';
// Drops hooks (business logic)
export { useDrops } from './use-drops';
export type { UseDropsReturn, DropCreationProgress, TransactionStatus } from './use-drops';

// Drops creation hook (combines business logic + blockchain)
export { useDropsCreation } from './use-drops-creation';
export type { UseDropsCreationReturn } from './use-drops-creation';

// Drops minting hook (combines business logic + blockchain)
export { useDropsMinting } from './use-drops-minting';
export type { UseDropsMintingReturn } from './use-drops-minting';

// Candy Machine blockchain hook (blockchain operations only)
export { useCandyMachineBlockchain } from './use-candy-machine-blockchain';
export type { UseCandyMachineBlockchainReturn } from './use-candy-machine-blockchain';
export { useCandyMachineState } from './use-candy-machine-state';
export type { UseCandyMachineStateOptions, UseCandyMachineStateReturn } from './use-candy-machine-state';

/**
 * @deprecated Legacy hook - Use modern hooks instead:
 * - useDropsCreation() for creating drops
 * - useDropsMinting() for minting
 * - useDrops() for drop business logic
 * - useCandyMachineBlockchain() for blockchain operations
 */
export { useCandyMachine } from './use-candy-machine';
export type { UseCandyMachineReturn } from './use-candy-machine';

