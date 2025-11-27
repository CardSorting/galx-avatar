'use client';

import { useState, useCallback } from 'react';
import { useSolanaWallet } from './use-solana-wallet';

// NFT Metadata interface
interface NFTMetadata {
  name: string;
  description: string;
  image: string;
  properties?: Record<string, any>;
}

export interface MintNFTResult {
  success: boolean;
  nftAddress?: string;
  metadataUri?: string;
  error?: string;
}

export interface UseSolanaNFTReturn {
  isMinting: boolean;
  error: string | null;
  mintNFT: (
    avatarId: string,
    imageUrl: string,
    metadata: NFTMetadata
  ) => Promise<MintNFTResult>;
  checkNFTStatus: (avatarId: string) => Promise<{ isMinted: boolean; nftAddress?: string }>;
}

/**
 * Custom hook for managing Solana NFT operations
 * Uses Metaplex and native Solana libraries
 * Integrates with Solana wallet authentication
 */
export function useSolanaNFT(): UseSolanaNFTReturn {
  const { walletAddress, isConnected, connect } = useSolanaWallet();
  const [isMinting, setIsMinting] = useState(false);
  const [error, setError] = useState<string | null>(null);


  /**
   * Mint an avatar as an NFT on Solana using Metaplex
   */
  const mintNFT = useCallback(
    async (
      avatarId: string,
      imageUrl: string,
      metadata: NFTMetadata
    ): Promise<MintNFTResult> => {
      if (!isConnected || !walletAddress) {
        try {
          await connect();
        } catch (err) {
          return {
            success: false,
            error: 'Please connect your Solana wallet to mint NFTs',
          };
        }
      }

      setIsMinting(true);
      setError(null);

      try {
        // Dynamic imports for Solana libraries
        const { Connection, PublicKey } = await import('@solana/web3.js');
        const { Metaplex } = await import('@metaplex-foundation/js');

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
          ? 'https://api.mainnet-beta.solana.com'
          : 'https://api.devnet.solana.com';
        
        const connection = new Connection(rpcUrl, 'confirmed');

        // Initialize Metaplex
        // Metaplex will use its default storage (can be configured)
        const metaplex = Metaplex.make(connection);
        
        // Note: Storage is handled automatically by Metaplex
        // You can configure custom storage if needed via metaplex.storage().setDriver()

        // Create a custom identity driver for the browser wallet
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

        // Set the identity
        metaplex.identity().setDriver(walletIdentity as any);

        // Create NFT metadata
        const nftMetadata = {
          name: metadata.name || `DreamBeesArt Avatar #${avatarId.slice(0, 8)}`,
          description: metadata.description || 'AI-generated avatar',
          image: imageUrl,
          properties: {
            avatarId,
            ...metadata.properties,
            createdAt: new Date().toISOString(),
          },
        };

        // Upload metadata to IPFS/Arweave
        const { uri } = await metaplex.nfts().uploadMetadata(nftMetadata);

        // Create NFT
        const { nft } = await metaplex.nfts().create({
          uri,
          name: nftMetadata.name,
          sellerFeeBasisPoints: 500, // 5% royalty
          symbol: 'DBA',
          creators: [{
            address: solana.publicKey,
            share: 100,
          }],
        }, {
          commitment: 'confirmed',
        });

        return {
          success: true,
          nftAddress: nft.address.toString(),
          metadataUri: uri,
        };
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to mint NFT';
        setError(errorMessage);
        console.error('NFT minting error:', err);
        return { success: false, error: errorMessage };
      } finally {
        setIsMinting(false);
      }
    },
    [isConnected, walletAddress, connect]
  );

  /**
   * Check if an avatar has been minted as NFT
   */
  const checkNFTStatus = useCallback(
    async (avatarId: string): Promise<{ isMinted: boolean; nftAddress?: string }> => {
      try {
        const { getSupabaseClient } = await import('@/lib/supabase/client');
        const supabase = getSupabaseClient();

        const { data: avatar, error } = await supabase
          .from('avatars')
          .select('nft_token_address, nft_contract_address')
          .eq('id', avatarId)
          .single();

        if (error) {
          return { isMinted: false };
        }

        // Check if NFT columns exist and avatar is minted
        const nftTokenAddress = avatar && typeof avatar === 'object' && 'nft_token_address' in avatar 
          ? (avatar as any).nft_token_address 
          : null;

        if (!nftTokenAddress) {
          return { isMinted: false };
        }

        return {
          isMinted: true,
          nftAddress: nftTokenAddress as string,
        };
      } catch (err) {
        console.error('Failed to check NFT status:', err);
        return { isMinted: false };
      }
    },
    []
  );

  return {
    isMinting,
    error,
    mintNFT,
    checkNFTStatus,
  };
}
