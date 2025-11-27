-- DreamBeesArt Avatar Forge Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Custom types
CREATE TYPE subscription_tier AS ENUM ('free', 'pro', 'studio');
CREATE TYPE subscription_status AS ENUM ('active', 'canceled', 'past_due', 'trialing');
CREATE TYPE notification_type AS ENUM ('new_follower', 'like', 'comment', 'mention', 'dm', 'system', 'featured');

-- ============================================
-- PROFILES TABLE (extends Supabase auth.users)
-- ============================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  cover_url TEXT,
  bio TEXT,
  is_premium BOOLEAN DEFAULT FALSE,
  tier subscription_tier DEFAULT 'free',
  followers_count INTEGER DEFAULT 0,
  following_count INTEGER DEFAULT 0,
  total_likes INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Username validation (alphanumeric, underscores, 3-30 chars)
ALTER TABLE profiles ADD CONSTRAINT username_format 
  CHECK (username ~* '^[a-zA-Z0-9_]{3,30}$');

-- ============================================
-- AVATARS TABLE
-- ============================================
CREATE TABLE avatars (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  prompt TEXT NOT NULL,
  is_public BOOLEAN DEFAULT TRUE,
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  parent_id UUID REFERENCES avatars(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_avatars_user_id ON avatars(user_id);
CREATE INDEX idx_avatars_created_at ON avatars(created_at DESC);
CREATE INDEX idx_avatars_public ON avatars(is_public) WHERE is_public = TRUE;
CREATE INDEX idx_avatars_likes ON avatars(likes_count DESC) WHERE is_public = TRUE;

-- ============================================
-- COLLECTIONS TABLE
-- ============================================
CREATE TABLE collections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  cover_url TEXT,
  cover_avatar_id UUID REFERENCES avatars(id) ON DELETE SET NULL,
  is_public BOOLEAN DEFAULT TRUE,
  avatar_count INTEGER DEFAULT 0,
  order_index INTEGER DEFAULT 0,
  tags TEXT[] DEFAULT '{}',
  template_type TEXT, -- 'smart', 'template', null for regular
  smart_criteria JSONB, -- For smart collections
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_collections_user_id ON collections(user_id);
CREATE INDEX idx_collections_order_index ON collections(user_id, order_index);
CREATE INDEX idx_collections_name_search ON collections USING gin(to_tsvector('english', name || ' ' || COALESCE(description, '')));

-- ============================================
-- COLLECTION_AVATARS JUNCTION TABLE
-- ============================================
CREATE TABLE collection_avatars (
  collection_id UUID REFERENCES collections(id) ON DELETE CASCADE,
  avatar_id UUID REFERENCES avatars(id) ON DELETE CASCADE,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  order_index INTEGER DEFAULT 0,
  PRIMARY KEY (collection_id, avatar_id)
);

CREATE INDEX idx_collection_avatars_order ON collection_avatars(collection_id, order_index);

-- ============================================
-- LIKES TABLE
-- ============================================
CREATE TABLE likes (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  avatar_id UUID REFERENCES avatars(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, avatar_id)
);

CREATE INDEX idx_likes_avatar_id ON likes(avatar_id);

-- ============================================
-- COMMENTS TABLE
-- ============================================
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  avatar_id UUID NOT NULL REFERENCES avatars(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_comments_avatar_id ON comments(avatar_id);
CREATE INDEX idx_comments_parent_id ON comments(parent_id);

-- ============================================
-- FOLLOWS TABLE
-- ============================================
CREATE TABLE follows (
  follower_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  following_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id != following_id) -- Prevent self-follow
);

CREATE INDEX idx_follows_following_id ON follows(following_id);

-- ============================================
-- NOTIFICATIONS TABLE
-- ============================================
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  target_type TEXT, -- 'avatar', 'comment', 'collection'
  target_id UUID,
  message TEXT,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, read) WHERE read = FALSE;

-- ============================================
-- CONVERSATIONS TABLE
-- ============================================
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  participant_1 UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  participant_2 UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (participant_1, participant_2),
  CHECK (participant_1 < participant_2) -- Ensure consistent ordering
);

CREATE INDEX idx_conversations_participants ON conversations(participant_1, participant_2);

-- ============================================
-- MESSAGES TABLE
-- ============================================
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  avatar_id UUID REFERENCES avatars(id) ON DELETE SET NULL, -- For sharing avatars
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_created_at ON messages(conversation_id, created_at DESC);

-- ============================================
-- SUBSCRIPTIONS TABLE
-- ============================================
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  tier subscription_tier DEFAULT 'free',
  status subscription_status DEFAULT 'active',
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_stripe ON subscriptions(stripe_subscription_id);

-- ============================================
-- GENERATION USAGE TABLE
-- ============================================
CREATE TABLE generation_usage (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  month TEXT NOT NULL, -- YYYY-MM format
  generation_count INTEGER DEFAULT 0,
  edit_count INTEGER DEFAULT 0,
  PRIMARY KEY (user_id, month)
);

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, username, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    LOWER(SPLIT_PART(NEW.email, '@', 1)) || '_' || SUBSTR(NEW.id::TEXT, 1, 8),
    COALESCE(NEW.raw_user_meta_data->>'full_name', SPLIT_PART(NEW.email, '@', 1))
  );
  
  -- Also create default subscription
  INSERT INTO subscriptions (user_id, tier, status)
  VALUES (NEW.id, 'free', 'active');
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Update likes_count on avatar when liked/unliked
CREATE OR REPLACE FUNCTION update_avatar_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE avatars SET likes_count = likes_count + 1 WHERE id = NEW.avatar_id;
    UPDATE profiles SET total_likes = total_likes + 1 
    WHERE id = (SELECT user_id FROM avatars WHERE id = NEW.avatar_id);
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE avatars SET likes_count = likes_count - 1 WHERE id = OLD.avatar_id;
    UPDATE profiles SET total_likes = total_likes - 1 
    WHERE id = (SELECT user_id FROM avatars WHERE id = OLD.avatar_id);
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_like_change
  AFTER INSERT OR DELETE ON likes
  FOR EACH ROW EXECUTE FUNCTION update_avatar_likes_count();

-- Update comments_count on avatar
CREATE OR REPLACE FUNCTION update_avatar_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE avatars SET comments_count = comments_count + 1 WHERE id = NEW.avatar_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE avatars SET comments_count = comments_count - 1 WHERE id = OLD.avatar_id;
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_comment_change
  AFTER INSERT OR DELETE ON comments
  FOR EACH ROW EXECUTE FUNCTION update_avatar_comments_count();

-- Update follow counts
CREATE OR REPLACE FUNCTION update_follow_counts()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE profiles SET following_count = following_count + 1 WHERE id = NEW.follower_id;
    UPDATE profiles SET followers_count = followers_count + 1 WHERE id = NEW.following_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE profiles SET following_count = following_count - 1 WHERE id = OLD.follower_id;
    UPDATE profiles SET followers_count = followers_count - 1 WHERE id = OLD.following_id;
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_follow_change
  AFTER INSERT OR DELETE ON follows
  FOR EACH ROW EXECUTE FUNCTION update_follow_counts();

-- Update collection avatar count
CREATE OR REPLACE FUNCTION update_collection_avatar_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE collections SET avatar_count = avatar_count + 1 WHERE id = NEW.collection_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE collections SET avatar_count = avatar_count - 1 WHERE id = OLD.collection_id;
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_collection_avatar_change
  AFTER INSERT OR DELETE ON collection_avatars
  FOR EACH ROW EXECUTE FUNCTION update_collection_avatar_count();

-- Update conversation last_message_at
CREATE OR REPLACE FUNCTION update_conversation_last_message()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE conversations SET last_message_at = NEW.created_at WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_new_message
  AFTER INSERT ON messages
  FOR EACH ROW EXECUTE FUNCTION update_conversation_last_message();

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE avatars ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_avatars ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE generation_usage ENABLE ROW LEVEL SECURITY;

-- Profiles: Public read, own write
CREATE POLICY "Profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Avatars: Public ones readable by all, own ones fully accessible
CREATE POLICY "Public avatars are viewable by everyone" ON avatars 
  FOR SELECT USING (is_public = TRUE OR user_id = auth.uid());
CREATE POLICY "Users can create their own avatars" ON avatars 
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own avatars" ON avatars 
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own avatars" ON avatars 
  FOR DELETE USING (auth.uid() = user_id);

-- Collections: Similar to avatars
CREATE POLICY "Public collections are viewable by everyone" ON collections 
  FOR SELECT USING (is_public = TRUE OR user_id = auth.uid());
CREATE POLICY "Users can manage own collections" ON collections 
  FOR ALL USING (auth.uid() = user_id);

-- Collection avatars
CREATE POLICY "Collection avatars viewable if collection is accessible" ON collection_avatars 
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM collections 
      WHERE id = collection_id AND (is_public = TRUE OR user_id = auth.uid())
    )
  );
CREATE POLICY "Users can manage own collection avatars" ON collection_avatars 
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM collections WHERE id = collection_id AND user_id = auth.uid()
    )
  );

-- Likes: Viewable by all, users can like/unlike
CREATE POLICY "Likes are viewable by everyone" ON likes FOR SELECT USING (true);
CREATE POLICY "Users can manage own likes" ON likes 
  FOR ALL USING (auth.uid() = user_id);

-- Comments: Viewable by all, users can manage own
CREATE POLICY "Comments are viewable by everyone" ON comments FOR SELECT USING (true);
CREATE POLICY "Users can create comments" ON comments 
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own comments" ON comments 
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own comments" ON comments 
  FOR DELETE USING (auth.uid() = user_id);

-- Follows: Viewable by all, users can manage own
CREATE POLICY "Follows are viewable by everyone" ON follows FOR SELECT USING (true);
CREATE POLICY "Users can manage own follows" ON follows 
  FOR ALL USING (auth.uid() = follower_id);

-- Notifications: Only own
CREATE POLICY "Users can view own notifications" ON notifications 
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON notifications 
  FOR UPDATE USING (auth.uid() = user_id);

-- Conversations: Only participants
CREATE POLICY "Users can view own conversations" ON conversations 
  FOR SELECT USING (auth.uid() = participant_1 OR auth.uid() = participant_2);
CREATE POLICY "Users can create conversations" ON conversations 
  FOR INSERT WITH CHECK (auth.uid() = participant_1 OR auth.uid() = participant_2);

-- Messages: Only conversation participants
CREATE POLICY "Users can view messages in their conversations" ON messages 
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM conversations 
      WHERE id = conversation_id 
      AND (participant_1 = auth.uid() OR participant_2 = auth.uid())
    )
  );
CREATE POLICY "Users can send messages in their conversations" ON messages 
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM conversations 
      WHERE id = conversation_id 
      AND (participant_1 = auth.uid() OR participant_2 = auth.uid())
    )
  );
CREATE POLICY "Users can update own message read status" ON messages 
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM conversations 
      WHERE id = conversation_id 
      AND (participant_1 = auth.uid() OR participant_2 = auth.uid())
    )
  );

-- Subscriptions: Only own
CREATE POLICY "Users can view own subscription" ON subscriptions 
  FOR SELECT USING (auth.uid() = user_id);

-- Generation usage: Only own
CREATE POLICY "Users can view own usage" ON generation_usage 
  FOR SELECT USING (auth.uid() = user_id);

-- ============================================
-- RPC FUNCTIONS FOR ATOMIC OPERATIONS
-- ============================================

-- Atomic increment for generation count (prevents race conditions)
CREATE OR REPLACE FUNCTION increment_generation_count(
  p_user_id UUID,
  p_month TEXT
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO generation_usage (user_id, month, generation_count, edit_count)
  VALUES (p_user_id, p_month, 1, 0)
  ON CONFLICT (user_id, month) 
  DO UPDATE SET generation_count = generation_usage.generation_count + 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Atomic increment for edit count
CREATE OR REPLACE FUNCTION increment_edit_count(
  p_user_id UUID,
  p_month TEXT
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO generation_usage (user_id, month, generation_count, edit_count)
  VALUES (p_user_id, p_month, 0, 1)
  ON CONFLICT (user_id, month) 
  DO UPDATE SET edit_count = generation_usage.edit_count + 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION increment_generation_count TO authenticated;
GRANT EXECUTE ON FUNCTION increment_edit_count TO authenticated;

-- ============================================
-- FULL-TEXT SEARCH FOR AVATARS
-- ============================================

-- Add search vector column for full-text search
ALTER TABLE avatars ADD COLUMN IF NOT EXISTS 
  search_vector tsvector 
  GENERATED ALWAYS AS (to_tsvector('english', prompt)) STORED;

-- Create GIN index for efficient full-text search
CREATE INDEX IF NOT EXISTS idx_avatars_search 
ON avatars USING GIN(search_vector);

-- Search avatars function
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION search_avatars TO authenticated;
GRANT EXECUTE ON FUNCTION search_avatars TO anon;

-- ============================================
-- NOTIFICATION TRIGGERS
-- ============================================

-- Create notification on like
CREATE OR REPLACE FUNCTION notify_on_like()
RETURNS TRIGGER AS $$
DECLARE
  avatar_owner_id UUID;
  actor_username TEXT;
BEGIN
  -- Get avatar owner
  SELECT user_id INTO avatar_owner_id FROM avatars WHERE id = NEW.avatar_id;
  
  -- Don't notify if liking own avatar
  IF avatar_owner_id = NEW.user_id THEN
    RETURN NEW;
  END IF;
  
  -- Get actor username
  SELECT username INTO actor_username FROM profiles WHERE id = NEW.user_id;
  
  -- Create notification
  INSERT INTO notifications (user_id, type, actor_id, target_type, target_id, message)
  VALUES (
    avatar_owner_id, 
    'like', 
    NEW.user_id, 
    'avatar', 
    NEW.avatar_id,
    actor_username || ' liked your avatar'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_like_notify
  AFTER INSERT ON likes
  FOR EACH ROW EXECUTE FUNCTION notify_on_like();

-- Create notification on follow
CREATE OR REPLACE FUNCTION notify_on_follow()
RETURNS TRIGGER AS $$
DECLARE
  actor_username TEXT;
BEGIN
  -- Get actor username
  SELECT username INTO actor_username FROM profiles WHERE id = NEW.follower_id;
  
  -- Create notification
  INSERT INTO notifications (user_id, type, actor_id, message)
  VALUES (
    NEW.following_id, 
    'new_follower', 
    NEW.follower_id,
    actor_username || ' started following you'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_follow_notify
  AFTER INSERT ON follows
  FOR EACH ROW EXECUTE FUNCTION notify_on_follow();

-- Create notification on comment
CREATE OR REPLACE FUNCTION notify_on_comment()
RETURNS TRIGGER AS $$
DECLARE
  avatar_owner_id UUID;
  actor_username TEXT;
BEGIN
  -- Get avatar owner
  SELECT user_id INTO avatar_owner_id FROM avatars WHERE id = NEW.avatar_id;
  
  -- Don't notify if commenting on own avatar
  IF avatar_owner_id = NEW.user_id THEN
    RETURN NEW;
  END IF;
  
  -- Get actor username
  SELECT username INTO actor_username FROM profiles WHERE id = NEW.user_id;
  
  -- Create notification
  INSERT INTO notifications (user_id, type, actor_id, target_type, target_id, message)
  VALUES (
    avatar_owner_id, 
    'comment', 
    NEW.user_id, 
    'avatar', 
    NEW.avatar_id,
    actor_username || ' commented on your avatar'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_comment_notify
  AFTER INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION notify_on_comment();

-- ============================================
-- STORAGE BUCKETS (run separately in Dashboard)
-- ============================================
-- Create these buckets in Supabase Dashboard > Storage:
-- 1. avatars-public (public bucket)
-- 2. avatars-private (private bucket)
-- 3. profile-images (public bucket)

