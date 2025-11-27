/**
 * Solana NFT Service
 * Handles NFT operations for avatars using Metaplex and Solana
 */

import { getSupabaseClient } from '@/lib/supabase/client';

export interface MintNFTParams {
  avatarId: string;
  userId: string;
  imageUrl: string;
  prompt: string;
  name?: string;
  description?: string;
}

export interface NFTMintResult {
  nftAddress: string;
  contractAddress: string;
  metadataUri: string;
  transactionSignature?: string;
}

export class SolanaNFTService {
  private get supabase() {
    return getSupabaseClient();
  }

  /**
   * Mint an avatar as an NFT on Solana
   */
  async mintAvatarAsNFT(params: MintNFTParams): Promise<NFTMintResult> {
    const { avatarId, userId, imageUrl, prompt, name, description } = params;

    // Verify avatar exists and belongs to user
    const { data: avatar, error: avatarError } = await this.supabase
      .from('avatars')
      .select('*')
      .eq('id', avatarId)
      .eq('user_id', userId)
      .single();

    if (avatarError || !avatar) {
      throw new Error('Avatar not found or access denied');
    }

    // Check if already minted
    if (avatar.nft_token_address) {
      throw new Error('Avatar already minted as NFT');
    }

    // Import NFT hook dynamically to avoid SSR issues
    // Note: This should be called from a client component
    const { useSolanaNFT } = await import('@/hooks/use-solana-nft');
    
    // This is a limitation - hooks can't be called directly in services
    // The minting should be done in a component using the hook
    throw new Error(
      'Use the useSolanaNFT hook in a component instead. ' +
      'This service is for database operations only.'
    );
  }

  /**
   * Update avatar with NFT information after minting
   */
  async updateAvatarWithNFT(
    avatarId: string,
    nftData: {
      contractAddress: string;
      tokenAddress: string;
      metadataUri: string;
    }
  ): Promise<void> {
    const { error } = await this.supabase
      .from('avatars')
      .update({
        nft_contract_address: nftData.contractAddress,
        nft_token_address: nftData.tokenAddress,
        nft_minted_at: new Date().toISOString(),
        nft_metadata_uri: nftData.metadataUri,
      })
      .eq('id', avatarId);

    if (error) {
      throw new Error(`Failed to update avatar with NFT info: ${error.message}`);
    }
  }

  /**
   * Get NFT information for an avatar
   */
  async getAvatarNFT(avatarId: string) {
    const { data: avatar, error } = await this.supabase
      .from('avatars')
      .select('nft_contract_address, nft_token_address, nft_minted_at, nft_metadata_uri')
      .eq('id', avatarId)
      .single();

    if (error) {
      return null;
    }

    if (!avatar?.nft_token_address) {
      return null;
    }

    return avatar;
  }

  /**
   * Get all NFTs for a user
   */
  async getUserNFTs(userId: string) {
    const { data: avatars, error } = await this.supabase
      .from('avatars')
      .select('id, image_url, prompt, nft_contract_address, nft_token_address, nft_minted_at')
      .eq('user_id', userId)
      .not('nft_token_address', 'is', null)
      .order('nft_minted_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch user NFTs: ${error.message}`);
    }

    return avatars || [];
  }

  /**
   * Check if avatar can be minted (not already minted, user owns it)
   */
  async canMintAvatar(avatarId: string, userId: string): Promise<{
    canMint: boolean;
    reason?: string;
  }> {
    const { data: avatar, error } = await this.supabase
      .from('avatars')
      .select('nft_token_address, user_id')
      .eq('id', avatarId)
      .single();

    if (error || !avatar) {
      return { canMint: false, reason: 'Avatar not found' };
    }

    if (avatar.user_id !== userId) {
      return { canMint: false, reason: 'You do not own this avatar' };
    }

    if (avatar.nft_token_address) {
      return { canMint: false, reason: 'Avatar already minted as NFT' };
    }

    return { canMint: true };
  }
}

