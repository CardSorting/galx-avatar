/**
 * Drops Creation Hook
 * Combines drops business logic with candy-machine blockchain operations
 * This is the main hook for creating drops from collections
 */

'use client';

import { useCallback } from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useDrops } from './use-drops';
import { useCandyMachineBlockchain } from './use-candy-machine-blockchain';
import { dropsService } from '@/lib/drops/drops-service';
import type { CreateDropParams, NFTDrop } from '@/types/drops';
import type { DropCreationProgress } from './use-drops';

export interface UseDropsCreationReturn {
  isCreating: boolean;
  error: string | null;
  creationProgress: DropCreationProgress | null;
  transactionStatus: ReturnType<typeof useCandyMachineBlockchain>['transactionStatus'];

  createDrop: (params: CreateDropParams) => Promise<{ success: boolean; drop?: NFTDrop; error?: string }>;
}

/**
 * Hook that combines drops business logic and candy-machine blockchain operations
 * for creating drops from collections
 */
export function useDropsCreation(): UseDropsCreationReturn {
  const { profile } = useAuth();
  const drops = useDrops();
  const blockchain = useCandyMachineBlockchain();

  const createDrop = useCallback(
    async (params: CreateDropParams): Promise<{ success: boolean; drop?: NFTDrop; error?: string }> => {
      if (!profile?.id) {
        return {
          success: false,
          error: 'User not authenticated',
        };
      }

      try {
        // Step 1: Get collection avatars
        drops.setCreationProgress({
          stage: 'uploading',
          progress: 0,
          message: 'Preparing assets...',
        });

        const avatars = await drops.getCollectionAvatars(params.collectionId);

        if (avatars.length === 0) {
          throw new Error('Collection is empty. Add avatars to the collection before creating a drop.');
        }

        if (avatars.length < params.supply) {
          throw new Error(`Collection has ${avatars.length} avatars, but drop supply is ${params.supply}. Reduce supply or add more avatars.`);
        }

        // Step 2: Upload assets
        const avatarAssets = avatars.slice(0, params.supply).map((avatar, index) => ({
          id: avatar.id,
          imageUrl: avatar.image_url,
          name: `${params.name} #${index + 1}`,
          description: avatar.prompt || `${params.name} NFT #${index + 1}`,
          properties: {
            index: index + 1,
            avatarId: avatar.id,
            collectionId: params.collectionId,
          },
        }));

        const uploadProgress = (completed: number, total: number) => {
          const progress = Math.round((completed / total) * 50);
          drops.setCreationProgress({
            stage: 'uploading',
            progress,
            message: `Uploading assets... ${completed}/${total}`,
            currentItem: completed,
            totalItems: total,
          });
        };

        const uploadedAssets = await blockchain.uploadAssets(avatarAssets, uploadProgress);

        // Step 3: Upload collection metadata
        const collectionImageUrl = params.imageUrl || avatars[0]?.image_url || '';
        let collectionMetadataUri = '';

        // Get Metaplex instance for metadata upload
        const { initializeMetaplexWithWallet } = await import('@/lib/candy-machine');
        const { createAssetUploadService } = await import('@/lib/candy-machine');
        const { metaplex } = await initializeMetaplexWithWallet();
        const uploadService = createAssetUploadService(metaplex);

        if (collectionImageUrl) {
          // Upload collection image if needed
          let collectionImageUri = collectionImageUrl;
          if (!collectionImageUrl.startsWith('http')) {
            collectionImageUri = await uploadService.uploadImage(collectionImageUrl);
          }

          collectionMetadataUri = await uploadService.uploadCollectionMetadata(
            params.name,
            params.description || `NFT Drop: ${params.name}`,
            collectionImageUri,
            {
              collectionId: params.collectionId,
              supply: params.supply,
              createdAt: new Date().toISOString(),
              items: uploadedAssets.length,
            }
          );
        }

        // Step 4: Get wallet for blockchain operations
        const { getSolanaWallet } = await import('@/lib/candy-machine');
        const { PublicKey } = await import('@solana/web3.js');
        const solana = getSolanaWallet();
        
        if (!solana || !solana.publicKey) {
          throw new Error('No Solana wallet found. Please connect your wallet.');
        }

        // Step 5: Create Candy Machine
        const priceLamports = Math.floor(params.priceSol * 1_000_000_000);
        
        const blockchainProgress = (progress: number, message: string) => {
          drops.setCreationProgress({
            stage: progress >= 90 ? 'adding-items' : 'creating-cm',
            progress: progress,
            message,
          });
        };

        const candyMachineResult = await blockchain.createCandyMachine(
          {
            items: uploadedAssets,
            priceLamports,
            goLiveDate: params.startDate || null,
            endDate: params.endDate || null,
            treasuryWallet: solana.publicKey,
            creator: solana.publicKey,
            name: params.name,
            symbol: 'DROP',
            sellerFeeBasisPoints: 500,
            collectionMetadataUri,
          },
          blockchainProgress
        );

        drops.setCreationProgress({
          stage: 'complete',
          progress: 100,
          message: 'Drop created successfully!',
        });

        drops.setTransactionStatus(blockchain.transactionStatus);

        // Step 6: Create drop record in database
        const drop = await dropsService.createDrop({
          user_id: profile.id,
          collection_id: params.collectionId,
          candy_machine_address: candyMachineResult.candyMachineAddress,
          collection_address: candyMachineResult.collectionAddress,
          collection_update_authority: candyMachineResult.collectionUpdateAuthority,
          name: params.name,
          description: params.description,
          image_url: params.imageUrl || avatars[0]?.image_url,
          supply: params.supply,
          minted_count: 0,
          price_sol: params.priceSol,
          start_date: params.startDate?.toISOString() || null,
          end_date: params.endDate?.toISOString() || null,
          is_active: true,
          metadata_uri: collectionMetadataUri,
        });

        // Step 7: Link any pending payment to this drop (if payment happened before drop creation)
        try {
          const response = await fetch('/api/drops/link-payment', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              dropId: drop.id,
              supply: params.supply,
              collectionId: params.collectionId,
            }),
          });

          if (!response.ok) {
            const error = await response.json();
            console.warn('Failed to link pending payment to drop:', error);
          }
        } catch (paymentLinkError) {
          // Log but don't fail drop creation if payment linking fails
          console.warn('Failed to link pending payment to drop:', paymentLinkError);
          // Payment can be linked manually later if needed
        }

        // Clear progress after delay
        setTimeout(() => {
          drops.setCreationProgress(null);
        }, 3000);

        return {
          success: true,
          drop,
        };
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to create drop';
        drops.setTransactionStatus({
          status: 'failed',
          error: errorMessage,
        });
        drops.setCreationProgress(null);
        return { success: false, error: errorMessage };
      }
    },
    [profile, drops, blockchain]
  );

  return {
    isCreating: blockchain.isProcessing,
    error: drops.error || blockchain.error,
    creationProgress: drops.creationProgress,
    transactionStatus: blockchain.transactionStatus,
    createDrop,
  };
}

