-- Add NFT columns to avatars table
-- Run this migration to enable NFT tracking for avatars

ALTER TABLE avatars 
ADD COLUMN IF NOT EXISTS nft_contract_address TEXT,
ADD COLUMN IF NOT EXISTS nft_token_address TEXT,
ADD COLUMN IF NOT EXISTS nft_minted_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS nft_metadata_uri TEXT;

-- Create index for NFT lookups
CREATE INDEX IF NOT EXISTS idx_avatars_nft_contract 
ON avatars(nft_contract_address) 
WHERE nft_contract_address IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_avatars_nft_token 
ON avatars(nft_token_address) 
WHERE nft_token_address IS NOT NULL;

-- Add comment for documentation
COMMENT ON COLUMN avatars.nft_contract_address IS 'Solana NFT Drop contract address';
COMMENT ON COLUMN avatars.nft_token_address IS 'Solana NFT token address (mint address)';
COMMENT ON COLUMN avatars.nft_minted_at IS 'Timestamp when NFT was minted';
COMMENT ON COLUMN avatars.nft_metadata_uri IS 'IPFS/Arweave URI for NFT metadata';

