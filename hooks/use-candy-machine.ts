'use client';

import { useState, useCallback } from 'react';
import { useSolanaWallet } from './use-solana-wallet';
import { useAuth } from '@/components/providers/AuthProvider';
import { candyMachineService } from '@/lib/nft/candy-machine-service';
import type { CreateDropParams, MintResult, DropStatusInfo, NFTDrop } from '@/types/drops';

export interface UseCandyMachineReturn {
  isCreating: boolean;
  isMinting: boolean;
  error: string | null;
  createDrop: (params: CreateDropParams) => Promise<{ success: boolean; drop?: NFTDrop; error?: string }>;
  mintFromDrop: (dropId: string) => Promise<MintResult>;
  getDropStatus: (drop: NFTDrop) => Promise<DropStatusInfo>;
}

/**
 * Custom hook for managing Candy Machine drops
 * Handles creation of drops and minting from drops
 */
export function useCandyMachine(): UseCandyMachineReturn {
  const { walletAddress, isConnected, connect } = useSolanaWallet();
  const { profile } = useAuth();
  const [isCreating, setIsCreating] = useState(false);
  const [isMinting, setIsMinting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Create a new Candy Machine drop from a collection
   */
  const createDrop = useCallback(
    async (params: CreateDropParams): Promise<{ success: boolean; drop?: NFTDrop; error?: string }> => {
      if (!isConnected || !walletAddress) {
        try {
          await connect();
        } catch (err) {
          return {
            success: false,
            error: 'Please connect your Solana wallet to create drops',
          };
        }
      }

      setIsCreating(true);
      setError(null);

      try {
        // Dynamic imports for Solana libraries
        const { Connection, PublicKey, Keypair } = await import('@solana/web3.js');
        const { Metaplex } = await import('@metaplex-foundation/js');
        const { create } = await import('@metaplex-foundation/mpl-candy-machine');

        // Get Solana wallet
        const solana = (window as any).solana || (window as any).phantom?.solana || (window as any).braveSolana;

        if (!solana || !solana.publicKey) {
          throw new Error('No Solana wallet found. Please install a Solana wallet extension.');
        }

        // Ensure wallet is connected
        if (!solana.isConnected) {
          await solana.connect();
        }

        // Initialize connection
        const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
        const rpcUrl = network === 'mainnet-beta' 
          ? process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com'
          : 'https://api.devnet.solana.com';
        
        const connection = new Connection(rpcUrl, 'confirmed');

        // Initialize Metaplex
        const metaplex = Metaplex.make(connection);

        // Create wallet identity driver
        const walletIdentity = {
          publicKey: solana.publicKey,
          signMessage: async (message: Uint8Array) => {
            const signed = await solana.signMessage(message, 'utf8');
            return signed.signature;
          },
          signTransaction: async (transaction: any) => {
            const signed = await solana.signTransaction(transaction);
            return signed;
          },
          signAllTransactions: async (transactions: any[]) => {
            const signed = await solana.signAllTransactions(transactions);
            return signed;
          },
        };

        metaplex.identity().setDriver(walletIdentity as any);

        // Get collection avatars
        const avatars = await candyMachineService.getCollectionAvatars(params.collectionId);

        if (avatars.length === 0) {
          throw new Error('Collection is empty. Add avatars to the collection before creating a drop.');
        }

        if (avatars.length < params.supply) {
          throw new Error(`Collection has ${avatars.length} avatars, but drop supply is ${params.supply}. Reduce supply or add more avatars.`);
        }

        // Upload collection metadata
        const collectionMetadata = {
          name: params.name,
          description: params.description || `NFT Drop: ${params.name}`,
          image: params.imageUrl || avatars[0]?.image_url || '',
          properties: {
            collectionId: params.collectionId,
            supply: params.supply,
            createdAt: new Date().toISOString(),
          },
        };

        const { uri: metadataUri } = await metaplex.nfts().uploadMetadata(collectionMetadata);

        // Create Candy Machine configuration
        const candyMachineKeypair = Keypair.generate();
        const treasuryPublicKey = solana.publicKey;

        // Convert SOL price to lamports (1 SOL = 1,000,000,000 lamports)
        const priceLamports = Math.floor(params.priceSol * 1_000_000_000);

        // Prepare items for Candy Machine
        // For now, we'll create a simple configuration
        // In a full implementation, you'd upload all avatar images and metadata first
        const items = avatars.slice(0, params.supply).map((avatar, index) => ({
          name: `${params.name} #${index + 1}`,
          uri: avatar.image_url, // In production, upload to IPFS/Arweave first
        }));

        // Note: Full Candy Machine V3 implementation requires:
        // 1. Uploading all images to IPFS/Arweave
        // 2. Creating metadata files for each item
        // 3. Creating the Candy Machine account
        // 4. Adding items to the Candy Machine
        // 
        // This is a simplified version. For production, you'd need to:
        // - Use @metaplex-foundation/mpl-candy-machine SDK methods
        // - Handle the full Candy Machine creation flow
        // - Upload assets in batches

        // For now, create a placeholder drop in the database
        // The actual Candy Machine creation would happen here
        if (!profile?.id) {
          throw new Error('User not authenticated');
        }

        const drop = await candyMachineService.createDrop({
          user_id: profile.id,
          collection_id: params.collectionId,
          candy_machine_address: candyMachineKeypair.publicKey.toString(), // Placeholder
          name: params.name,
          description: params.description,
          image_url: params.imageUrl || avatars[0]?.image_url,
          supply: params.supply,
          minted_count: 0,
          price_sol: params.priceSol,
          start_date: params.startDate?.toISOString() || null,
          end_date: params.endDate?.toISOString() || null,
          is_active: true,
          metadata_uri: metadataUri,
        });

        return {
          success: true,
          drop,
        };
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to create drop';
        setError(errorMessage);
        console.error('Drop creation error:', err);
        return { success: false, error: errorMessage };
      } finally {
        setIsCreating(false);
      }
    },
    [isConnected, walletAddress, connect, profile]
  );

  /**
   * Mint an NFT from a drop
   */
  const mintFromDrop = useCallback(
    async (dropId: string): Promise<MintResult> => {
      if (!isConnected || !walletAddress) {
        try {
          await connect();
        } catch (err) {
          return {
            success: false,
            error: 'Please connect your Solana wallet to mint',
          };
        }
      }

      setIsMinting(true);
      setError(null);

      try {
        // Get drop information
        const drop = await candyMachineService.getDrop(dropId);
        if (!drop) {
          throw new Error('Drop not found');
        }

        // Check drop status
        const status = candyMachineService.getDropStatus(drop);
        if (!status.canMint) {
          throw new Error(status.reason || 'Cannot mint from this drop');
        }

        // Dynamic imports
        const { Connection, PublicKey } = await import('@solana/web3.js');
        const { Metaplex } = await import('@metaplex-foundation/js');

        // Get Solana wallet
        const solana = (window as any).solana || (window as any).phantom?.solana || (window as any).braveSolana;

        if (!solana || !solana.publicKey) {
          throw new Error('No Solana wallet found.');
        }

        // Initialize connection
        const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
        const rpcUrl = network === 'mainnet-beta' 
          ? process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com'
          : 'https://api.devnet.solana.com';
        
        const connection = new Connection(rpcUrl, 'confirmed');
        const metaplex = Metaplex.make(connection);

        // Create wallet identity
        const walletIdentity = {
          publicKey: solana.publicKey,
          signMessage: async (message: Uint8Array) => {
            const signed = await solana.signMessage(message, 'utf8');
            return signed.signature;
          },
          signTransaction: async (transaction: any) => {
            const signed = await solana.signTransaction(transaction);
            return signed;
          },
          signAllTransactions: async (transactions: any[]) => {
            const signed = await solana.signAllTransactions(transactions);
            return signed;
          },
        };

        metaplex.identity().setDriver(walletIdentity as any);

        // Mint from Candy Machine
        // Note: This is a simplified version
        // Full implementation would use the Candy Machine SDK to mint
        if (!drop.candy_machine_address) {
          throw new Error('Candy Machine not initialized');
        }

        const candyMachineAddress = new PublicKey(drop.candy_machine_address);

        // In a full implementation, you would:
        // 1. Fetch the Candy Machine account
        // 2. Create a mint transaction
        // 3. Sign and send the transaction
        // 4. Wait for confirmation
        // 5. Update the drop's minted count

        // For now, return a placeholder result
        // TODO: Implement actual Candy Machine minting
        const mintAddress = PublicKey.generate().toString();
        const signature = 'placeholder_signature';

        // Update minted count
        await candyMachineService.incrementMintedCount(dropId);

        return {
          success: true,
          mintAddress,
          signature,
        };
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to mint NFT';
        setError(errorMessage);
        console.error('Minting error:', err);
        return { success: false, error: errorMessage };
      } finally {
        setIsMinting(false);
      }
    },
    [isConnected, walletAddress, connect]
  );

  /**
   * Get drop status
   */
  const getDropStatus = useCallback(
    async (drop: NFTDrop): Promise<DropStatusInfo> => {
      return candyMachineService.getDropStatus(drop);
    },
    []
  );

  return {
    isCreating,
    isMinting,
    error,
    createDrop,
    mintFromDrop,
    getDropStatus,
  };
}

