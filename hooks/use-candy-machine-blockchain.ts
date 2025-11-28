/**
 * Candy Machine Blockchain Hook
 * Handles ONLY blockchain operations for Candy Machine
 * Separated from drops business logic
 */

'use client';

import { useState, useCallback } from 'react';
import { useSolanaWallet } from './use-solana-wallet';
import {
  createCandyMachineV3,
  addItemsToCandyMachine,
  createAssetUploadService,
  initializeMetaplexWithWallet,
} from '@/lib/candy-machine';
import type {
  CreateCandyMachineRequest,
  CreateCandyMachineResponse,
  MintFromCandyMachineRequest,
  MintFromCandyMachineResponse,
} from '@/lib/candy-machine/interfaces';
import type { UploadedAsset } from '@/lib/nft/asset-upload-service';

export interface TransactionStatus {
  signature?: string;
  status: 'pending' | 'confirmed' | 'failed';
  error?: string;
}

export interface UseCandyMachineBlockchainReturn {
  isProcessing: boolean;
  transactionStatus: TransactionStatus | null;
  error: string | null;

  // Blockchain Operations
  createCandyMachine: (
    request: CreateCandyMachineRequest,
    onProgress?: (progress: number, message: string) => void
  ) => Promise<CreateCandyMachineResponse>;
  
  mintFromCandyMachine: (
    request: MintFromCandyMachineRequest
  ) => Promise<MintFromCandyMachineResponse>;
  
  uploadAssets: (
    assets: Array<{ id: string; imageUrl: string; name: string; description?: string; properties?: Record<string, any> }>,
    onProgress?: (completed: number, total: number) => void
  ) => Promise<UploadedAsset[]>;
}

/**
 * Hook for Candy Machine blockchain operations only
 * Does not handle business logic or database operations
 */
export function useCandyMachineBlockchain(): UseCandyMachineBlockchainReturn {
  const { isConnected, connect } = useSolanaWallet();
  const [isProcessing, setIsProcessing] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<TransactionStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const uploadAssets = useCallback(
    async (
      assets: Array<{ id: string; imageUrl: string; name: string; description?: string; properties?: Record<string, any> }>,
      onProgress?: (completed: number, total: number) => void
    ): Promise<UploadedAsset[]> => {
      if (!isConnected) {
        await connect();
      }

      setIsProcessing(true);
      setError(null);

      try {
        const { initializeMetaplexWithWallet } = await import('@/lib/candy-machine');
        const { createAssetUploadService } = await import('@/lib/candy-machine');
        
        const { metaplex } = await initializeMetaplexWithWallet();
        const uploadService = createAssetUploadService(metaplex);

        const result = await uploadService.batchUploadAssets(
          assets.map(asset => ({
            id: asset.id,
            imageUrl: asset.imageUrl,
            name: asset.name,
            description: asset.description,
            properties: asset.properties,
          })),
          onProgress
        );

        if (!result.success) {
          throw new Error(result.error || 'Failed to upload assets');
        }

        return result.assets;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to upload assets';
        setError(errorMessage);
        throw err;
      } finally {
        setIsProcessing(false);
      }
    },
    [isConnected, connect]
  );

  const createCandyMachine = useCallback(
    async (
      request: CreateCandyMachineRequest,
      onProgress?: (progress: number, message: string) => void
    ): Promise<CreateCandyMachineResponse> => {
      if (!isConnected) {
        await connect();
      }

      setIsProcessing(true);
      setError(null);
      setTransactionStatus({ status: 'pending' });

      try {
        const { initializeMetaplexWithWallet } = await import('@/lib/candy-machine');
        const { createCandyMachineV3: createCM, addItemsToCandyMachine: addItems } = await import('@/lib/candy-machine');
        const { PublicKey } = await import('@solana/web3.js');

        const { metaplex } = await initializeMetaplexWithWallet();

        if (onProgress) onProgress(60, 'Creating Candy Machine on blockchain...');

        // Create Candy Machine
        const result = await createCM(metaplex, request);

        if (onProgress) onProgress(70, 'Adding items to Candy Machine...');

        // Add items
        await addItems(metaplex, new PublicKey(result.candyMachineAddress), request.items);

        setTransactionStatus({
          signature: result.signature,
          status: 'confirmed',
        });

        return result;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to create Candy Machine';
        setError(errorMessage);
        setTransactionStatus({
          status: 'failed',
          error: errorMessage,
        });
        throw err;
      } finally {
        setIsProcessing(false);
      }
    },
    [isConnected, connect]
  );

  const mintFromCandyMachine = useCallback(
    async (request: MintFromCandyMachineRequest): Promise<MintFromCandyMachineResponse> => {
      if (!isConnected) {
        await connect();
      }

      setIsProcessing(true);
      setError(null);
      setTransactionStatus({ status: 'pending' });

      try {
        const { initializeMetaplexWithWallet } = await import('@/lib/candy-machine');
        const { PublicKey } = await import('@solana/web3.js');

        const { metaplex } = await initializeMetaplexWithWallet();

        // Fetch Candy Machine
        const candyMachine = await metaplex
          .candyMachines()
          .findByAddress({ address: new PublicKey(request.candyMachineAddress) });

        // Mint NFT
        const { nft, response } = await metaplex
          .candyMachines()
          .mint({
            candyMachine,
            collectionUpdateAuthority: request.collectionUpdateAuthority,
          });

        setTransactionStatus({
          signature: response.signature,
          status: 'confirmed',
        });

        return {
          mintAddress: nft.address.toString(),
          signature: response.signature,
          nftAddress: nft.address.toString(),
        };
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to mint NFT';
        setError(errorMessage);
        setTransactionStatus({
          status: 'failed',
          error: errorMessage,
        });
        throw err;
      } finally {
        setIsProcessing(false);
      }
    },
    [isConnected, connect]
  );

  return {
    isProcessing,
    transactionStatus,
    error,
    createCandyMachine,
    mintFromCandyMachine,
    uploadAssets,
  };
}

