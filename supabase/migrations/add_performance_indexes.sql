-- Migration: Add performance indexes for common query patterns
-- These indexes optimize frequently used queries for better responsiveness

-- Composite index for getUserAvatars: user_id + created_at DESC
-- This allows efficient queries filtering by user and ordering by creation date
CREATE INDEX IF NOT EXISTS idx_avatars_user_created 
ON avatars(user_id, created_at DESC);

-- Composite index for public avatars filtered by user
-- Useful for queries that filter by user_id and is_public
CREATE INDEX IF NOT EXISTS idx_avatars_user_public 
ON avatars(user_id, is_public) 
WHERE is_public = TRUE;

-- Composite index for collection avatars queries
-- Optimizes queries that filter by collection_id and order by order_index
-- Note: This complements the existing idx_collection_avatars_order index
CREATE INDEX IF NOT EXISTS idx_collection_avatars_collection_order 
ON collection_avatars(collection_id, order_index ASC);

-- Index for collection avatars with added_at for sorting
CREATE INDEX IF NOT EXISTS idx_collection_avatars_collection_added 
ON collection_avatars(collection_id, added_at DESC);

-- Index for generation_usage lookups (user_id + month)
-- This is already covered by the PRIMARY KEY, but adding explicit index for clarity
CREATE INDEX IF NOT EXISTS idx_generation_usage_user_month 
ON generation_usage(user_id, month);

-- Index for collections filtered by user and public status
CREATE INDEX IF NOT EXISTS idx_collections_user_public 
ON collections(user_id, is_public);

-- Index for collections filtered by user and order_index (composite)
-- This complements the existing idx_collections_order_index
CREATE INDEX IF NOT EXISTS idx_collections_user_order 
ON collections(user_id, order_index ASC);

-- Add comment for documentation
COMMENT ON INDEX idx_avatars_user_created IS 'Optimizes getUserAvatars queries filtering by user_id and ordering by created_at';
COMMENT ON INDEX idx_avatars_user_public IS 'Optimizes queries filtering user avatars by public status';
COMMENT ON INDEX idx_collection_avatars_collection_order IS 'Optimizes collection avatar queries ordered by order_index';
COMMENT ON INDEX idx_collection_avatars_collection_added IS 'Optimizes collection avatar queries ordered by added_at';

