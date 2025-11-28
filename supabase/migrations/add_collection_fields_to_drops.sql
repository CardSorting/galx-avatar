-- Migration: Add collection address and update authority to nft_drops table
-- This allows us to properly track the collection NFT and its update authority
-- instead of assuming the creator is always the update authority

-- Add collection_address column
ALTER TABLE nft_drops 
ADD COLUMN IF NOT EXISTS collection_address TEXT;

-- Add collection_update_authority column
ALTER TABLE nft_drops 
ADD COLUMN IF NOT EXISTS collection_update_authority TEXT;

-- Create index for collection_address lookups
CREATE INDEX IF NOT EXISTS idx_nft_drops_collection_address 
ON nft_drops(collection_address) 
WHERE collection_address IS NOT NULL;

-- Add comments for documentation
COMMENT ON COLUMN nft_drops.collection_address IS 'Solana address of the collection NFT created for this drop';
COMMENT ON COLUMN nft_drops.collection_update_authority IS 'Solana address of the update authority for the collection NFT';

