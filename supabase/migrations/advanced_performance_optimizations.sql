-- Migration: Advanced Performance Optimizations
-- This migration adds covering indexes, expression indexes, and optimizations
-- for world-class database performance

-- ============================================
-- COVERING INDEXES (Index-Only Scans)
-- ============================================

-- Covering index for getUserAvatars queries
-- Includes all columns needed for the query, allowing index-only scans
CREATE INDEX IF NOT EXISTS idx_avatars_user_created_covering 
ON avatars(user_id, created_at DESC)
INCLUDE (id, image_url, prompt, is_public, likes_count, comments_count, parent_id);

-- Covering index for public avatars with creator info
-- Optimizes getPublicAvatars queries
CREATE INDEX IF NOT EXISTS idx_avatars_public_likes_covering
ON avatars(is_public, likes_count DESC, created_at DESC)
INCLUDE (id, user_id, image_url, prompt, comments_count)
WHERE is_public = TRUE;

-- Covering index for collection avatars queries
-- Includes order_index and added_at for efficient sorting
CREATE INDEX IF NOT EXISTS idx_collection_avatars_collection_covering
ON collection_avatars(collection_id, order_index ASC)
INCLUDE (avatar_id, added_at);

-- ============================================
-- EXPRESSION INDEXES
-- ============================================

-- Index for username lookups (case-insensitive)
-- Useful for profile lookups by username
CREATE INDEX IF NOT EXISTS idx_profiles_username_lower
ON profiles(LOWER(username));

-- Index for month-based generation usage queries
-- Optimizes queries filtering by month format
CREATE INDEX IF NOT EXISTS idx_generation_usage_user_month
ON generation_usage(user_id, month)
WHERE month IS NOT NULL;

-- Index for date-based queries (extract date from timestamp)
-- Useful for queries filtering by date
CREATE INDEX IF NOT EXISTS idx_avatars_created_date
ON avatars((created_at::date));

-- ============================================
-- FUNCTION VOLATILITY OPTIMIZATION
-- ============================================

-- Mark functions as STABLE or IMMUTABLE where appropriate
-- This helps PostgreSQL optimize query plans

-- Mark search function as STABLE (same input = same output within transaction)
CREATE OR REPLACE FUNCTION search_avatars(
  search_query TEXT,
  result_limit INTEGER DEFAULT 20,
  result_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  image_url TEXT,
  prompt TEXT,
  is_public BOOLEAN,
  likes_count INTEGER,
  comments_count INTEGER,
  created_at TIMESTAMPTZ,
  rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.id,
    a.user_id,
    a.image_url,
    a.prompt,
    a.is_public,
    a.likes_count,
    a.comments_count,
    a.created_at,
    ts_rank(a.search_vector, to_tsquery('english', search_query)) AS rank
  FROM avatars a
  WHERE a.is_public = TRUE
    AND a.search_vector @@ to_tsquery('english', search_query)
  ORDER BY rank DESC, a.likes_count DESC
  LIMIT result_limit
  OFFSET result_offset;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Mark helper functions as STABLE
CREATE OR REPLACE FUNCTION get_user_avatar_count(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM avatars
  WHERE user_id = p_user_id;
  
  RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION get_user_public_avatar_count(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM avatars
  WHERE user_id = p_user_id AND is_public = TRUE;
  
  RETURN v_count;
END;
$$;

-- ============================================
-- ADDITIONAL STRATEGIC INDEXES
-- ============================================

-- Index for subscription tier lookups (for filtering by tier)
CREATE INDEX IF NOT EXISTS idx_subscriptions_tier_status
ON subscriptions(tier, status)
WHERE status = 'active';

-- Index for notifications unread queries (already exists but ensure optimal)
-- Composite index for efficient unread notification queries
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread_created
ON notifications(user_id, read, created_at DESC)
WHERE read = FALSE;

-- Index for collection search (name and description)
-- Complements existing GIN index with B-tree for exact matches
CREATE INDEX IF NOT EXISTS idx_collections_name_lower
ON collections(LOWER(name));

-- Index for avatar prompt searches (for ilike queries)
-- Note: Full-text search is better, but this helps with prefix searches
-- Only create if pg_trgm extension is available
DO $$
BEGIN
  -- Check if pg_trgm extension exists
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN
    CREATE INDEX IF NOT EXISTS idx_avatars_prompt_trgm
    ON avatars USING gin(prompt gin_trgm_ops);
  ELSE
    -- Try to create extension (requires superuser in some setups)
    BEGIN
      CREATE EXTENSION IF NOT EXISTS pg_trgm;
      CREATE INDEX IF NOT EXISTS idx_avatars_prompt_trgm
      ON avatars USING gin(prompt gin_trgm_ops);
    EXCEPTION WHEN OTHERS THEN
      -- Extension creation failed, skip trigram index
      RAISE NOTICE 'pg_trgm extension not available, skipping trigram index';
    END;
  END IF;
END $$;

-- ============================================
-- QUERY OPTIMIZATION HINTS
-- ============================================

-- Add statistics targets for better query planning
-- Increase statistics for frequently queried columns
ALTER TABLE avatars ALTER COLUMN user_id SET STATISTICS 1000;
ALTER TABLE avatars ALTER COLUMN created_at SET STATISTICS 1000;
ALTER TABLE avatars ALTER COLUMN is_public SET STATISTICS 500;
ALTER TABLE collections ALTER COLUMN user_id SET STATISTICS 1000;
ALTER TABLE collection_avatars ALTER COLUMN collection_id SET STATISTICS 1000;

-- ============================================
-- VACUUM AND ANALYZE STRATEGY
-- ============================================

-- Create function to analyze tables with high update frequency
-- This should be run periodically (e.g., via cron job)
CREATE OR REPLACE FUNCTION analyze_frequently_updated_tables()
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  -- Analyze tables that are frequently updated
  ANALYZE avatars;
  ANALYZE collections;
  ANALYZE collection_avatars;
  ANALYZE likes;
  ANALYZE comments;
  ANALYZE profiles;
  ANALYZE notifications;
  
  -- Update statistics for better query planning
  ANALYZE VERBOSE;
END;
$$;

-- ============================================
-- COMMENTS
-- ============================================

COMMENT ON INDEX idx_avatars_user_created_covering IS 'Covering index for getUserAvatars - enables index-only scans';
COMMENT ON INDEX idx_avatars_public_likes_covering IS 'Covering index for public avatar queries - includes all needed columns';
COMMENT ON INDEX idx_profiles_username_lower IS 'Case-insensitive username lookup optimization';
COMMENT ON INDEX idx_avatars_created_date IS 'Date-based query optimization';
COMMENT ON INDEX idx_avatars_prompt_trgm IS 'Trigram index for prompt prefix searches';
COMMENT ON FUNCTION analyze_frequently_updated_tables() IS 'Run periodically to maintain optimal query plans';

