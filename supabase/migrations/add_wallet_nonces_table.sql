-- Create wallet_nonces table for secure nonce storage
-- This table stores server-issued nonces for wallet authentication
-- Nonces are time-bound and bound to origin/IP to prevent replay attacks

CREATE TABLE IF NOT EXISTS wallet_nonces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nonce TEXT NOT NULL UNIQUE,
  origin TEXT NOT NULL,
  ip_address INET,
  user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Indexes for performance
  CONSTRAINT wallet_nonces_nonce_key UNIQUE (nonce)
);

-- Index for cleanup queries (expired nonces)
CREATE INDEX IF NOT EXISTS idx_wallet_nonces_expires_at ON wallet_nonces(expires_at);

-- Index for nonce lookup
CREATE INDEX IF NOT EXISTS idx_wallet_nonces_nonce ON wallet_nonces(nonce) WHERE used_at IS NULL;

-- Index for origin/IP tracking (rate limiting)
CREATE INDEX IF NOT EXISTS idx_wallet_nonces_origin_ip ON wallet_nonces(origin, ip_address, created_at);

-- Function to clean up expired nonces (run periodically)
CREATE OR REPLACE FUNCTION cleanup_expired_nonces()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM wallet_nonces
  WHERE expires_at < NOW() - INTERVAL '1 hour'; -- Keep expired nonces for 1 hour for audit
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

-- RLS policies (if needed in future)
ALTER TABLE wallet_nonces ENABLE ROW LEVEL SECURITY;

-- Policy: Only service role can access (no client access)
CREATE POLICY "Service role only" ON wallet_nonces
  FOR ALL
  USING (auth.role() = 'service_role');

COMMENT ON TABLE wallet_nonces IS 'Stores server-issued nonces for wallet authentication. Nonces are time-bound and bound to origin/IP to prevent replay attacks.';
COMMENT ON COLUMN wallet_nonces.nonce IS 'The cryptographic nonce value';
COMMENT ON COLUMN wallet_nonces.origin IS 'The origin URL that requested the nonce';
COMMENT ON COLUMN wallet_nonces.ip_address IS 'The IP address of the requester (for rate limiting)';
COMMENT ON COLUMN wallet_nonces.expires_at IS 'When the nonce expires (typically 5 minutes)';
COMMENT ON COLUMN wallet_nonces.used_at IS 'When the nonce was used (NULL if unused)';

