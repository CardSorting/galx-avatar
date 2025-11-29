-- Migration: Add monetization fields to nft_drops table
-- Supports the simplified creation fee only monetization model

-- Add creation fee columns to nft_drops table
ALTER TABLE nft_drops 
  ADD COLUMN IF NOT EXISTS creation_fee NUMERIC(10, 2),
  ADD COLUMN IF NOT EXISTS creation_fee_paid BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS creation_fee_payment_method TEXT CHECK (creation_fee_payment_method IN ('stripe', 'sol', 'free_promo')),
  ADD COLUMN IF NOT EXISTS creation_fee_transaction_id TEXT,
  ADD COLUMN IF NOT EXISTS creation_fee_paid_at TIMESTAMPTZ;

-- Add subscription tier tracking (for discounts)
ALTER TABLE nft_drops
  ADD COLUMN IF NOT EXISTS subscription_tier_at_creation TEXT DEFAULT 'free' CHECK (subscription_tier_at_creation IN ('free', 'pro', 'studio'));

-- Create drop_transactions table for fee tracking and accounting
CREATE TABLE IF NOT EXISTS drop_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  drop_id UUID REFERENCES nft_drops(id) ON DELETE CASCADE, -- Nullable to support pending payments (linked later)
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('creation_fee', 'refund')),
  amount NUMERIC(10, 2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  payment_method TEXT CHECK (payment_method IN ('stripe', 'sol', 'free_promo', 'refund')),
  transaction_id TEXT, -- Stripe payment intent ID, Solana tx signature, or other payment reference
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  metadata JSONB, -- Additional transaction metadata (Stripe details, etc.)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_drop_transactions_drop_id ON drop_transactions(drop_id) WHERE drop_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_drop_transactions_type ON drop_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_drop_transactions_status ON drop_transactions(status);
CREATE INDEX IF NOT EXISTS idx_drop_transactions_created_at ON drop_transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_drop_transactions_pending ON drop_transactions((metadata->>'pending_linking')) WHERE drop_id IS NULL; -- Index for finding pending payments
CREATE INDEX IF NOT EXISTS idx_nft_drops_creation_fee_paid ON nft_drops(creation_fee_paid) WHERE creation_fee_paid = TRUE;

-- Add comments for documentation
COMMENT ON COLUMN nft_drops.creation_fee IS 'One-time creation fee charged for creating the drop';
COMMENT ON COLUMN nft_drops.creation_fee_paid IS 'Whether the creation fee has been paid';
COMMENT ON COLUMN nft_drops.creation_fee_payment_method IS 'Method used to pay creation fee (stripe, sol, or free_promo)';
COMMENT ON COLUMN nft_drops.creation_fee_transaction_id IS 'Payment transaction ID (Stripe payment intent ID or Solana tx signature)';
COMMENT ON COLUMN nft_drops.creation_fee_paid_at IS 'Timestamp when creation fee was paid';
COMMENT ON COLUMN nft_drops.subscription_tier_at_creation IS 'User subscription tier at time of drop creation (for discount tracking)';
COMMENT ON TABLE drop_transactions IS 'Tracks all financial transactions related to drops (creation fees, refunds, etc.)';

-- Function to update updated_at timestamp for drop_transactions
CREATE OR REPLACE FUNCTION update_drop_transactions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at for drop_transactions
CREATE TRIGGER update_drop_transactions_updated_at
  BEFORE UPDATE ON drop_transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_drop_transactions_updated_at();

-- RLS Policies for drop_transactions
ALTER TABLE drop_transactions ENABLE ROW LEVEL SECURITY;

-- Users can view transactions for their own drops or pending transactions for themselves
CREATE POLICY "Users can view own drop transactions" ON drop_transactions
  FOR SELECT USING (
    -- Can view if linked to their drop
    EXISTS (
      SELECT 1 FROM nft_drops
      WHERE nft_drops.id = drop_transactions.drop_id
      AND nft_drops.user_id = auth.uid()
    )
    OR
    -- Can view if pending and matches their user_id in metadata
    (
      drop_id IS NULL 
      AND metadata->>'supabase_user_id' = auth.uid()::text
      AND metadata->>'pending_linking' = 'true'
    )
  );

-- Only system can insert/update transactions (via service role)
-- This is handled via service role in API routes

