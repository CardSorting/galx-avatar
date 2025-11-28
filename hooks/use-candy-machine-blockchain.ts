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
import {
  retryWithBackoff,
  checkWalletConnection,
  isWalletDisconnected,
} from '@/lib/shared/transaction-retry';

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

      // Verify wallet is still connected
      if (!checkWalletConnection()) {
        const error = new Error('Wallet disconnected. Please reconnect your wallet.');
        setError(error.message);
        setTransactionStatus({
          status: 'failed',
          error: error.message,
        });
        throw error;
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

        // Create Candy Machine with retry logic
        const createResult = await retryWithBackoff(
          async () => {
            // Check wallet connection before each attempt
            if (!checkWalletConnection()) {
              throw new Error('Wallet disconnected during operation. Please reconnect your wallet.');
            }
            return await createCM(metaplex, request);
          },
          {
            maxRetries: 3,
            initialDelay: 2000,
            onRetry: (attempt, error) => {
              if (onProgress) {
                onProgress(60, `Retrying Candy Machine creation (attempt ${attempt}/3)...`);
              }
              console.warn(`Candy Machine creation attempt ${attempt} failed:`, error);
            },
          }
        );

        if (!createResult.success || !createResult.result) {
          const error = createResult.error || new Error('Failed to create Candy Machine');
          
          // Check if wallet was disconnected
          if (isWalletDisconnected(error)) {
            setError('Wallet disconnected. Please reconnect and try again.');
          } else {
            setError(error.message);
          }
          
          setTransactionStatus({
            status: 'failed',
            error: error.message,
          });
          throw error;
        }

        const result = createResult.result;

        if (onProgress) onProgress(70, 'Adding items to Candy Machine...');

        // Add items with retry logic
        const addItemsResult = await retryWithBackoff(
          async () => {
            // Check wallet connection before each attempt
            if (!checkWalletConnection()) {
              throw new Error('Wallet disconnected during operation. Please reconnect your wallet.');
            }
            return await addItems(metaplex, new PublicKey(result.candyMachineAddress), request.items);
          },
          {
            maxRetries: 3,
            initialDelay: 2000,
            onRetry: (attempt, error) => {
              if (onProgress) {
                onProgress(70, `Retrying item addition (attempt ${attempt}/3)...`);
              }
              console.warn(`Item addition attempt ${attempt} failed:`, error);
            },
          }
        );

        if (!addItemsResult.success) {
          const error = addItemsResult.error || new Error('Failed to add items to Candy Machine');
          
          // Check if wallet was disconnected
          if (isWalletDisconnected(error)) {
            setError('Wallet disconnected. Please reconnect and try again.');
          } else {
            setError(error.message);
          }
          
          setTransactionStatus({
            status: 'failed',
            error: error.message,
          });
          throw error;
        }

        setTransactionStatus({
          signature: result.signature,
          status: 'confirmed',
        });

        return result;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        const errorMessage = error.message || 'Failed to create Candy Machine';
        
        // Check if wallet was disconnected
        if (isWalletDisconnected(error)) {
          setError('Wallet disconnected. Please reconnect and try again.');
        } else {
          setError(errorMessage);
        }
        
        setTransactionStatus({
          status: 'failed',
          error: errorMessage,
        });
        throw error;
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

      // Verify wallet is still connected
      if (!checkWalletConnection()) {
        const error = new Error('Wallet disconnected. Please reconnect your wallet.');
        setError(error.message);
        setTransactionStatus({
          status: 'failed',
          error: error.message,
        });
        throw error;
      }

      setIsProcessing(true);
      setError(null);
      setTransactionStatus({ status: 'pending' });

      try {
        const { initializeMetaplexWithWallet } = await import('@/lib/candy-machine');
        const { PublicKey } = await import('@solana/web3.js');

        const { metaplex } = await initializeMetaplexWithWallet();

        // Fetch Candy Machine with retry logic
        const fetchResult = await retryWithBackoff(
          async () => {
            // Check wallet connection before each attempt
            if (!checkWalletConnection()) {
              throw new Error('Wallet disconnected during operation. Please reconnect your wallet.');
            }
            return await metaplex
              .candyMachines()
              .findByAddress({ address: new PublicKey(request.candyMachineAddress) });
          },
          {
            maxRetries: 3,
            initialDelay: 1000,
            onRetry: (attempt, error) => {
              console.warn(`Candy Machine fetch attempt ${attempt} failed:`, error);
              setTransactionStatus({
                status: 'pending',
                error: `Retrying... (attempt ${attempt}/3)`,
              });
            },
          }
        );

        if (!fetchResult.success || !fetchResult.result) {
          const error = fetchResult.error || new Error('Failed to fetch Candy Machine');
          
          // Check if wallet was disconnected
          if (isWalletDisconnected(error)) {
            setError('Wallet disconnected. Please reconnect and try again.');
          } else {
            setError(error.message);
          }
          
          setTransactionStatus({
            status: 'failed',
            error: error.message,
          });
          throw error;
        }

        const candyMachine = fetchResult.result;

        // Mint NFT with retry logic
        const mintResult = await retryWithBackoff(
          async () => {
            // Check wallet connection before each attempt
            if (!checkWalletConnection()) {
              throw new Error('Wallet disconnected during operation. Please reconnect your wallet.');
            }
            
            const result = await metaplex
              .candyMachines()
              .mint({
                candyMachine,
                collectionUpdateAuthority: request.collectionUpdateAuthority,
              });
            
            return result;
          },
          {
            maxRetries: 3,
            initialDelay: 2000,
            maxDelay: 10000,
            onRetry: (attempt, error) => {
              console.warn(`Mint attempt ${attempt} failed:`, error);
              setTransactionStatus({
                status: 'pending',
                error: `Retrying mint... (attempt ${attempt}/3)`,
              });
            },
          }
        );

        if (!mintResult.success || !mintResult.result) {
          const error = mintResult.error || new Error('Failed to mint NFT');
          
          // Check if wallet was disconnected
          if (isWalletDisconnected(error)) {
            setError('Wallet disconnected. Please reconnect and try again.');
          } else {
            setError(error.message);
          }
          
          setTransactionStatus({
            status: 'failed',
            error: error.message,
          });
          throw error;
        }

        const { nft, response } = mintResult.result;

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
        const error = err instanceof Error ? err : new Error(String(err));
        const errorMessage = error.message || 'Failed to mint NFT';
        
        // Check if wallet was disconnected
        if (isWalletDisconnected(error)) {
          setError('Wallet disconnected. Please reconnect and try again.');
        } else {
          setError(errorMessage);
        }
        
        setTransactionStatus({
          status: 'failed',
          error: errorMessage,
        });
        throw error;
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

