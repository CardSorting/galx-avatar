-- Migration: Add NFT Drops table for Candy Machine drops
-- Run this migration to enable NFT drop functionality

-- Create nft_drops table
CREATE TABLE IF NOT EXISTS nft_drops (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  collection_id UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  candy_machine_address TEXT UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  supply INTEGER NOT NULL CHECK (supply > 0),
  minted_count INTEGER DEFAULT 0 CHECK (minted_count >= 0),
  price_sol NUMERIC(10, 9) DEFAULT 0 CHECK (price_sol >= 0),
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  metadata_uri TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT valid_date_range CHECK (end_date IS NULL OR end_date > start_date)
);

-- Create indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_nft_drops_user_id ON nft_drops(user_id);
CREATE INDEX IF NOT EXISTS idx_nft_drops_collection_id ON nft_drops(collection_id);
CREATE INDEX IF NOT EXISTS idx_nft_drops_candy_machine_address ON nft_drops(candy_machine_address) WHERE candy_machine_address IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_nft_drops_is_active ON nft_drops(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_nft_drops_start_date ON nft_drops(start_date) WHERE start_date IS NOT NULL;

-- Add comments for documentation
COMMENT ON TABLE nft_drops IS 'NFT drops created using Metaplex Candy Machine';
COMMENT ON COLUMN nft_drops.candy_machine_address IS 'Solana Candy Machine program address';
COMMENT ON COLUMN nft_drops.supply IS 'Total number of NFTs in the drop';
COMMENT ON COLUMN nft_drops.minted_count IS 'Number of NFTs already minted';
COMMENT ON COLUMN nft_drops.price_sol IS 'Price per NFT in SOL (0 for free drops)';
COMMENT ON COLUMN nft_drops.metadata_uri IS 'IPFS/Arweave URI for collection metadata';

-- Enable RLS
ALTER TABLE nft_drops ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Public drops are viewable by everyone
CREATE POLICY "Public drops are viewable by everyone" ON nft_drops
  FOR SELECT USING (is_active = TRUE);

-- Users can view their own drops (active or inactive)
CREATE POLICY "Users can view own drops" ON nft_drops
  FOR SELECT USING (auth.uid() = user_id);

-- Users can create their own drops
CREATE POLICY "Users can create own drops" ON nft_drops
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own drops
CREATE POLICY "Users can update own drops" ON nft_drops
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete their own drops
CREATE POLICY "Users can delete own drops" ON nft_drops
  FOR DELETE USING (auth.uid() = user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_nft_drops_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at
CREATE TRIGGER update_nft_drops_updated_at
  BEFORE UPDATE ON nft_drops
  FOR EACH ROW
  EXECUTE FUNCTION update_nft_drops_updated_at();

