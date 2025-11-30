-- Migration: Add distributed rate limiting table
-- Enables rate limiting across multiple Cloud Run instances using PostgreSQL

-- Create rate_limits table to track request counts per identifier
CREATE TABLE IF NOT EXISTS rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0,
  max_requests INTEGER NOT NULL,
  window_ms INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Unique constraint: one record per identifier per window
  CONSTRAINT rate_limits_identifier_window_unique UNIQUE (identifier, window_start)
);

-- Index for efficient lookups and cleanup
CREATE INDEX IF NOT EXISTS idx_rate_limits_identifier_window ON rate_limits(identifier, window_start);
CREATE INDEX IF NOT EXISTS idx_rate_limits_window_start ON rate_limits(window_start);

-- Function to atomically increment rate limit counter
-- Uses PostgreSQL's ON CONFLICT to handle race conditions across instances
CREATE OR REPLACE FUNCTION increment_rate_limit(
  p_identifier TEXT,
  p_window_start TIMESTAMPTZ,
  p_max_requests INTEGER,
  p_window_ms INTEGER
)
RETURNS TABLE(request_count INTEGER, limit_exceeded BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_request_count INTEGER;
  v_limit_exceeded BOOLEAN;
BEGIN
  -- Insert or update the rate limit record atomically
  INSERT INTO rate_limits (identifier, window_start, request_count, max_requests, window_ms, updated_at)
  VALUES (p_identifier, p_window_start, 1, p_max_requests, p_window_ms, NOW())
  ON CONFLICT (identifier, window_start)
  DO UPDATE SET
    request_count = rate_limits.request_count + 1,
    updated_at = NOW()
  RETURNING rate_limits.request_count INTO v_request_count;

  -- Check if limit exceeded
  v_limit_exceeded := v_request_count > p_max_requests;

  -- Return the result
  RETURN QUERY SELECT v_request_count, v_limit_exceeded;
END;
$$;

-- Function to clean up expired rate limit records
CREATE OR REPLACE FUNCTION cleanup_expired_rate_limits()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Delete records older than 1 hour (safety buffer for longest window)
  DELETE FROM rate_limits
  WHERE window_start < NOW() - INTERVAL '1 hour';
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

-- RLS policies (service role only)
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;

-- Policy: Only service role can access
CREATE POLICY "Service role only" ON rate_limits
  FOR ALL
  USING (auth.role() = 'service_role');

COMMENT ON TABLE rate_limits IS 'Stores rate limit counters for distributed rate limiting across Cloud Run instances';
COMMENT ON COLUMN rate_limits.identifier IS 'Unique identifier (IP address, user ID, etc.)';
COMMENT ON COLUMN rate_limits.window_start IS 'Start of the rate limit window (rounded to window boundary)';
COMMENT ON COLUMN rate_limits.request_count IS 'Current number of requests in this window';
COMMENT ON COLUMN rate_limits.max_requests IS 'Maximum requests allowed in this window';
COMMENT ON COLUMN rate_limits.window_ms IS 'Window duration in milliseconds';

