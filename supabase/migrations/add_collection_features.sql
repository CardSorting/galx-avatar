-- Migration: Add collection features (tags, cover_avatar_id, template_type, smart_criteria)
-- Run this migration to add new features to the collections table

-- Add new columns to collections table
ALTER TABLE collections 
  ADD COLUMN IF NOT EXISTS cover_avatar_id UUID REFERENCES avatars(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS template_type TEXT,
  ADD COLUMN IF NOT EXISTS smart_criteria JSONB;

-- Create index for tags array for better search performance
CREATE INDEX IF NOT EXISTS idx_collections_tags ON collections USING GIN(tags);

-- Create index for template_type for filtering
CREATE INDEX IF NOT EXISTS idx_collections_template_type ON collections(template_type) WHERE template_type IS NOT NULL;

-- Add comment for documentation
COMMENT ON COLUMN collections.cover_avatar_id IS 'Specific avatar to use as collection cover image';
COMMENT ON COLUMN collections.tags IS 'Array of tags for categorizing collections';
COMMENT ON COLUMN collections.template_type IS 'Type of collection: smart, template, or null for regular';
COMMENT ON COLUMN collections.smart_criteria IS 'JSON criteria for smart collections that auto-populate';

