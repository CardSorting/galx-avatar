-- Migration: Optimize database triggers and functions for better performance
-- This migration improves trigger efficiency and adds missing optimizations

-- ============================================
-- OPTIMIZE TRIGGER FUNCTIONS
-- ============================================

-- Optimize update_avatar_likes_count trigger
-- Problem: Uses subquery to get user_id, which is inefficient
-- Solution: Store user_id in trigger context or use JOIN
CREATE OR REPLACE FUNCTION update_avatar_likes_count()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id UUID;
BEGIN
  -- Get user_id once and reuse it
  IF TG_OP = 'INSERT' THEN
    SELECT user_id INTO v_user_id FROM avatars WHERE id = NEW.avatar_id;
    IF v_user_id IS NOT NULL THEN
      -- Update avatar likes_count
      UPDATE avatars SET likes_count = likes_count + 1 WHERE id = NEW.avatar_id;
      -- Update profile total_likes (single query with known user_id)
      UPDATE profiles SET total_likes = total_likes + 1 WHERE id = v_user_id;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    SELECT user_id INTO v_user_id FROM avatars WHERE id = OLD.avatar_id;
    IF v_user_id IS NOT NULL THEN
      -- Update avatar likes_count
      UPDATE avatars SET likes_count = likes_count - 1 WHERE id = OLD.avatar_id;
      -- Update profile total_likes (single query with known user_id)
      UPDATE profiles SET total_likes = total_likes - 1 WHERE id = v_user_id;
    END IF;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Optimize notification triggers to reduce queries
-- Problem: notify_on_like makes 2 separate SELECT queries
-- Solution: Use single query with JOIN or store data in trigger
CREATE OR REPLACE FUNCTION notify_on_like()
RETURNS TRIGGER AS $$
DECLARE
  v_avatar_owner_id UUID;
  v_actor_username TEXT;
BEGIN
  -- Get both avatar owner and actor username in a single query
  SELECT 
    a.user_id,
    p.username
  INTO 
    v_avatar_owner_id,
    v_actor_username
  FROM avatars a
  JOIN profiles p ON p.id = NEW.user_id
  WHERE a.id = NEW.avatar_id;
  
  -- Don't notify if liking own avatar or if data not found
  IF v_avatar_owner_id IS NULL OR v_avatar_owner_id = NEW.user_id THEN
    RETURN NEW;
  END IF;
  
  -- Create notification
  INSERT INTO notifications (user_id, type, actor_id, target_type, target_id, message)
  VALUES (
    v_avatar_owner_id, 
    'like', 
    NEW.user_id, 
    'avatar', 
    NEW.avatar_id,
    v_actor_username || ' liked your avatar'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Optimize notify_on_comment trigger similarly
CREATE OR REPLACE FUNCTION notify_on_comment()
RETURNS TRIGGER AS $$
DECLARE
  v_avatar_owner_id UUID;
  v_actor_username TEXT;
BEGIN
  -- Get both avatar owner and actor username in a single query
  SELECT 
    a.user_id,
    p.username
  INTO 
    v_avatar_owner_id,
    v_actor_username
  FROM avatars a
  JOIN profiles p ON p.id = NEW.user_id
  WHERE a.id = NEW.avatar_id;
  
  -- Don't notify if commenting on own avatar or if data not found
  IF v_avatar_owner_id IS NULL OR v_avatar_owner_id = NEW.user_id THEN
    RETURN NEW;
  END IF;
  
  -- Create notification
  INSERT INTO notifications (user_id, type, actor_id, target_type, target_id, message)
  VALUES (
    v_avatar_owner_id, 
    'comment', 
    NEW.user_id, 
    'avatar', 
    NEW.avatar_id,
    v_actor_username || ' commented on your avatar'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Optimize notify_on_follow trigger
CREATE OR REPLACE FUNCTION notify_on_follow()
RETURNS TRIGGER AS $$
DECLARE
  v_actor_username TEXT;
BEGIN
  -- Get actor username
  SELECT username INTO v_actor_username FROM profiles WHERE id = NEW.follower_id;
  
  -- Create notification if username found
  IF v_actor_username IS NOT NULL THEN
    INSERT INTO notifications (user_id, type, actor_id, message)
    VALUES (
      NEW.following_id, 
      'new_follower', 
      NEW.follower_id,
      v_actor_username || ' started following you'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- ADD MISSING INDEXES
-- ============================================

-- Index for collection_avatars lookups by avatar_id (reverse lookup)
CREATE INDEX IF NOT EXISTS idx_collection_avatars_avatar_id 
ON collection_avatars(avatar_id);

-- Index for comments parent_id lookups (for nested comments)
CREATE INDEX IF NOT EXISTS idx_comments_parent_avatar 
ON comments(avatar_id, parent_id) WHERE parent_id IS NOT NULL;

-- Index for notifications unread lookups (already exists but ensure it's optimal)
-- The existing index idx_notifications_unread should be sufficient

-- Index for likes lookups by user (for "liked by user" queries)
CREATE INDEX IF NOT EXISTS idx_likes_user_id 
ON likes(user_id, created_at DESC);

-- Index for collection lookups by public status and user
CREATE INDEX IF NOT EXISTS idx_collections_public_user 
ON collections(is_public, user_id) WHERE is_public = TRUE;

-- Index for avatars by parent_id (for avatar variants/edits)
CREATE INDEX IF NOT EXISTS idx_avatars_parent_id 
ON avatars(parent_id) WHERE parent_id IS NOT NULL;

-- ============================================
-- ADDITIONAL RPC FUNCTIONS
-- ============================================

-- Add RPC function for edit count increment (consistent with generation count)
-- This should already exist, but ensure it's optimized
-- The existing increment_edit_count function is already optimal

-- Function to get user's avatar count (for dashboard stats)
CREATE OR REPLACE FUNCTION get_user_avatar_count(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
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

GRANT EXECUTE ON FUNCTION get_user_avatar_count TO authenticated;

-- Function to get user's public avatar count
CREATE OR REPLACE FUNCTION get_user_public_avatar_count(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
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

GRANT EXECUTE ON FUNCTION get_user_public_avatar_count TO authenticated;

-- Function to batch check if avatars are in collection
-- Useful for bulk operations
CREATE OR REPLACE FUNCTION check_avatars_in_collection(
  p_collection_id UUID,
  p_avatar_ids UUID[]
)
RETURNS TABLE(avatar_id UUID, is_in_collection BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.id AS avatar_id,
    EXISTS(
      SELECT 1 
      FROM collection_avatars ca 
      WHERE ca.collection_id = p_collection_id 
        AND ca.avatar_id = a.id
    ) AS is_in_collection
  FROM unnest(p_avatar_ids) AS a(id);
END;
$$;

GRANT EXECUTE ON FUNCTION check_avatars_in_collection TO authenticated;

-- ============================================
-- COMMENTS
-- ============================================

COMMENT ON FUNCTION update_avatar_likes_count() IS 'Optimized trigger function that reduces subqueries by storing user_id in variable';
COMMENT ON FUNCTION notify_on_like() IS 'Optimized notification trigger that uses JOIN to reduce queries from 2 to 1';
COMMENT ON FUNCTION notify_on_comment() IS 'Optimized notification trigger that uses JOIN to reduce queries from 2 to 1';
COMMENT ON INDEX idx_collection_avatars_avatar_id IS 'Enables efficient reverse lookups: find collections containing an avatar';
COMMENT ON INDEX idx_likes_user_id IS 'Optimizes queries for finding all avatars liked by a user';
COMMENT ON INDEX idx_avatars_parent_id IS 'Optimizes queries for finding avatar variants/edits';

