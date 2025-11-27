-- Migration: Remove messaging functionality (conversations and messages tables)
-- This migration removes all messaging-related database objects
-- Note: Dropping tables with CASCADE will automatically remove all dependent objects
-- (triggers, policies, indexes, etc.), but we list them explicitly for clarity

-- Drop tables (messages first due to foreign key dependency)
-- CASCADE will automatically remove:
-- - All triggers (on_new_message)
-- - All RLS policies
-- - All indexes
-- - All foreign key constraints
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS conversations CASCADE;

-- Drop the function (if it still exists for any reason)
DROP FUNCTION IF EXISTS update_conversation_last_message();

