-- Migration: Enhance payment tracking with granular state management
-- Adds comprehensive tracking, audit trails, and edge case handling

-- Add payment status tracking to nft_drops (replaces simple boolean)
ALTER TABLE nft_drops
  ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending_payment' 
    CHECK (payment_status IN (
      'pending_payment',
      'payment_initiated',
      'payment_processing',
      'payment_completed',
      'payment_failed',
      'payment_refunded',
      'payment_disputed',
      'payment_cancelled'
    )),
  ADD COLUMN IF NOT EXISTS payment_state_metadata JSONB,
  ADD COLUMN IF NOT EXISTS last_payment_attempt_at TIMESTAMPTZ;

-- Add comment
COMMENT ON COLUMN nft_drops.payment_status IS 'Granular payment status tracking';
COMMENT ON COLUMN nft_drops.payment_state_metadata IS 'Full payment state machine metadata';
COMMENT ON COLUMN nft_drops.last_payment_attempt_at IS 'Timestamp of last payment attempt';

-- Enhance drop_transactions table with better status tracking
ALTER TABLE drop_transactions
  ADD COLUMN IF NOT EXISTS status_detail TEXT,
  ADD COLUMN IF NOT EXISTS failure_reason TEXT,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ;

-- Update status enum to match new states
ALTER TABLE drop_transactions
  DROP CONSTRAINT IF EXISTS drop_transactions_status_check;

ALTER TABLE drop_transactions
  ADD CONSTRAINT drop_transactions_status_check 
    CHECK (status IN (
      'pending',
      'initiated',
      'processing',
      'completed',
      'failed',
      'refunded',
      'disputed',
      'cancelled'
    ));

-- Create payment_audit_log table for comprehensive audit trail
CREATE TABLE IF NOT EXISTS payment_audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  drop_id UUID REFERENCES nft_drops(id) ON DELETE CASCADE,
  transaction_id TEXT, -- Reference to transaction (could be drop_transactions.id or external ID)
  event_type TEXT NOT NULL CHECK (event_type IN (
    'payment_initiated',
    'payment_attempted',
    'payment_succeeded',
    'payment_failed',
    'payment_refunded',
    'payment_cancelled',
    'payment_disputed',
    'state_transition',
    'payment_linked',
    'payment_unlinked',
    'refund_processed',
    'dispute_created',
    'dispute_resolved',
    'manual_intervention',
    'system_error'
  )),
  status_before TEXT,
  status_after TEXT,
  payment_method TEXT,
  amount NUMERIC(10, 2),
  currency TEXT DEFAULT 'USD',
  actor_type TEXT NOT NULL CHECK (actor_type IN ('user', 'system', 'admin')),
  actor_id UUID, -- User ID if actor_type is 'user' or 'admin'
  message TEXT NOT NULL,
  metadata JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for audit log
CREATE INDEX IF NOT EXISTS idx_payment_audit_drop_id ON payment_audit_log(drop_id);
CREATE INDEX IF NOT EXISTS idx_payment_audit_transaction_id ON payment_audit_log(transaction_id);
CREATE INDEX IF NOT EXISTS idx_payment_audit_event_type ON payment_audit_log(event_type);
CREATE INDEX IF NOT EXISTS idx_payment_audit_created_at ON payment_audit_log(created_at);
CREATE INDEX IF NOT EXISTS idx_payment_audit_actor ON payment_audit_log(actor_type, actor_id);

-- Create payment_promotions table for flexible discount tracking
CREATE TABLE IF NOT EXISTS payment_promotions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed_amount')),
  discount_value NUMERIC(10, 2) NOT NULL,
  max_discount_amount NUMERIC(10, 2), -- Cap for percentage discounts
  min_purchase_amount NUMERIC(10, 2), -- Minimum purchase to use promotion
  max_uses INTEGER, -- Maximum number of uses (null = unlimited)
  uses_count INTEGER DEFAULT 0,
  valid_from TIMESTAMPTZ NOT NULL,
  valid_until TIMESTAMPTZ,
  applicable_tiers TEXT[] DEFAULT ARRAY['free', 'pro', 'studio'], -- Which subscription tiers can use
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Track promotion usage
CREATE TABLE IF NOT EXISTS promotion_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  promotion_id UUID REFERENCES payment_promotions(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  drop_id UUID REFERENCES nft_drops(id) ON DELETE SET NULL,
  transaction_id TEXT,
  discount_amount NUMERIC(10, 2) NOT NULL,
  used_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(promotion_id, transaction_id) -- Prevent duplicate usage per transaction
);

-- Create indexes for promotions
CREATE INDEX IF NOT EXISTS idx_payment_promotions_code ON payment_promotions(code) WHERE code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payment_promotions_valid ON payment_promotions(valid_from, valid_until);
CREATE INDEX IF NOT EXISTS idx_promotion_usage_promotion ON promotion_usage(promotion_id);
CREATE INDEX IF NOT EXISTS idx_promotion_usage_user ON promotion_usage(user_id);

-- Add RLS policies for audit log (read-only for users, write for system)
ALTER TABLE payment_audit_log ENABLE ROW LEVEL SECURITY;

-- Users can view audit logs for their own drops
CREATE POLICY "Users can view own drop audit logs" ON payment_audit_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM nft_drops
      WHERE nft_drops.id = payment_audit_log.drop_id
      AND nft_drops.user_id = auth.uid()
    )
  );


-- Add comments
COMMENT ON TABLE payment_audit_log IS 'Comprehensive audit trail of all payment-related events';
COMMENT ON TABLE payment_promotions IS 'Flexible promotion and discount codes';
COMMENT ON TABLE promotion_usage IS 'Tracks usage of promotion codes';

