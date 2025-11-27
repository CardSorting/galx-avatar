'use client';

import { useState, useEffect } from 'react';
import { useSolanaWallet } from '@/hooks/use-solana-wallet';
import { useSolanaNFT } from '@/hooks/use-solana-nft';
import { SolanaNFTService } from '@/lib/nft/solana-nft-service';
import { getSupabaseClient } from '@/lib/supabase/client';

interface MintNFTButtonProps {
  avatarId: string;
  imageUrl: string;
  prompt: string;
  userId: string;
}

export function MintNFTButton({ avatarId, imageUrl, prompt, userId }: MintNFTButtonProps) {
  const { isConnected, walletAddress, connect } = useSolanaWallet();
  const { isMinting, mintNFT, checkNFTStatus, error: nftError } = useSolanaNFT();
  const [minted, setMinted] = useState(false);
  const [nftAddress, setNftAddress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  // Check if already minted on mount
  useEffect(() => {
    const checkMinted = async () => {
      try {
        const status = await checkNFTStatus(avatarId);
        if (status.isMinted) {
          setMinted(true);
          setNftAddress(status.nftAddress || null);
        }
      } catch (err) {
        console.error('Failed to check NFT status:', err);
      } finally {
        setChecking(false);
      }
    };

    checkMinted();
  }, [avatarId, checkNFTStatus]);

  const handleMint = async () => {
    if (!isConnected) {
      try {
        await connect();
      } catch (err) {
        setError('Failed to connect wallet. Please try again.');
      }
      return;
    }

    try {
      setError(null);
      
      // Verify user owns the avatar
      const service = new SolanaNFTService();
      const canMint = await service.canMintAvatar(avatarId, userId);
      
      if (!canMint.canMint) {
        setError(canMint.reason || 'Cannot mint this avatar');
        return;
      }

      // Mint NFT
      const result = await mintNFT(avatarId, imageUrl, {
        name: `DreamBeesArt Avatar #${avatarId.slice(0, 8)}`,
        description: prompt,
        image: imageUrl,
        properties: {
          avatarId,
          prompt,
        },
      });

      if (!result.success) {
        setError(result.error || 'Failed to mint NFT');
        return;
      }

      // Update database with NFT information
      if (result.nftAddress) {
        await service.updateAvatarWithNFT(avatarId, {
          contractAddress: '', // Not used for Metaplex NFTs (no contract address)
          tokenAddress: result.nftAddress,
          metadataUri: result.metadataUri || '', // Metadata URI from Metaplex
        });
      }

      setMinted(true);
      setNftAddress(result.nftAddress || null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to mint NFT';
      setError(errorMessage);
      console.error('Minting error:', err);
    }
  };

  if (checking) {
    return (
      <div className="flex items-center gap-2 text-slate-400">
        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <span className="text-sm">Checking...</span>
      </div>
    );
  }

  if (minted) {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-green-500">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          <span className="font-medium">Minted as NFT</span>
        </div>
        {nftAddress && (
          <a
            href={`https://solscan.io/token/${nftAddress}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-cyan-400 hover:text-cyan-300 underline"
          >
            View on Solscan
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleMint}
        disabled={isMinting}
        className="px-4 py-2 bg-gradient-to-r from-[#9945FF] to-[#14F195] text-white rounded-lg font-medium hover:from-[#7A35CC] hover:to-[#11C177] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-500/20"
      >
        {isMinting ? (
          <span className="flex items-center gap-2">
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Minting NFT...
          </span>
        ) : isConnected ? (
          'Mint as NFT'
        ) : (
          'Connect Wallet to Mint'
        )}
      </button>
      {(error || nftError) && (
        <p className="text-sm text-red-400">{error || nftError}</p>
      )}
      {!isConnected && (
        <p className="text-xs text-slate-400">
          Connect your Solana wallet to mint this avatar as an NFT
        </p>
      )}
    </div>
  );
}

