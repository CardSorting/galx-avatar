-- DreamBeesArt Avatar Forge - Storage Bucket Policies
-- Run this in your Supabase SQL Editor after creating the buckets
-- 
-- IMPORTANT: Create the buckets first in Supabase Dashboard → Storage
-- Then run this script to set up the access policies

-- ============================================
-- CREATE STORAGE BUCKETS
-- ============================================
-- Note: Buckets must be created in the Dashboard first:
-- Dashboard → Storage → New bucket
--
-- Create these buckets:
-- 1. avatars-public (public bucket)
-- 2. avatars-private (private bucket)
-- 3. profile-images (public bucket)

-- If buckets don't exist, create them via SQL:
INSERT INTO storage.buckets (id, name, public) 
VALUES 
  ('avatars-public', 'avatars-public', true),
  ('avatars-private', 'avatars-private', false),
  ('profile-images', 'profile-images', true)
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- AVATARS-PUBLIC BUCKET POLICIES
-- ============================================

-- Policy: Public avatar images are viewable by everyone
CREATE POLICY "Public avatar images are viewable by everyone"
ON storage.objects FOR SELECT
USING (bucket_id = 'avatars-public');

-- Policy: Authenticated users can upload public avatars to their folder
-- Folder structure: {user_id}/{filename}
CREATE POLICY "Users can upload public avatars"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'avatars-public' 
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy: Users can update their own public avatars
CREATE POLICY "Users can update their public avatars"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'avatars-public' 
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'avatars-public' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy: Users can delete their own public avatars
CREATE POLICY "Users can delete their public avatars"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'avatars-public' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- ============================================
-- AVATARS-PRIVATE BUCKET POLICIES
-- ============================================

-- Policy: Users can manage their private avatars (full access)
-- Folder structure: {user_id}/{filename}
CREATE POLICY "Users can manage their private avatars"
ON storage.objects FOR ALL
USING (
  bucket_id = 'avatars-private' 
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'avatars-private' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- ============================================
-- PROFILE-IMAGES BUCKET POLICIES
-- ============================================

-- Policy: Profile images are viewable by everyone
CREATE POLICY "Profile images are viewable by everyone"
ON storage.objects FOR SELECT
USING (bucket_id = 'profile-images');

-- Policy: Users can upload their own profile image
-- Folder structure: {user_id}/{filename}
CREATE POLICY "Users can upload their profile image"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'profile-images' 
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy: Users can update their own profile image
CREATE POLICY "Users can update their profile image"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'profile-images' 
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'profile-images' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy: Users can delete their own profile image
CREATE POLICY "Users can delete their profile image"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'profile-images' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

