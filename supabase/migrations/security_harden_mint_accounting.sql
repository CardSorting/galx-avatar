-- Security Hardening: Block direct client updates to minted_count
-- Only allow server-side updates through verified mint-proof endpoint

-- Drop the update policy that allows users to update their drops
-- We'll recreate it after adding the trigger
DROP POLICY IF EXISTS "Users can update own drops" ON nft_drops;

-- Create a trigger function to prevent minted_count changes from client
-- Server-side updates (via admin client) bypass RLS and triggers
CREATE OR REPLACE FUNCTION prevent_minted_count_client_update()
RETURNS TRIGGER AS $$
BEGIN
  -- If minted_count is being changed and the user is not service_role (server-side)
  -- Block the update
  IF OLD.minted_count IS DISTINCT FROM NEW.minted_count THEN
    -- Check if this is a service_role operation (server-side)
    -- Service role operations bypass this check
    IF current_setting('request.jwt.claims', true)::json->>'role' != 'service_role' THEN
      RAISE EXCEPTION 'Direct updates to minted_count are not allowed. Use /api/drops/mint-proof endpoint instead.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger
DROP TRIGGER IF EXISTS prevent_minted_count_update ON nft_drops;
CREATE TRIGGER prevent_minted_count_update
  BEFORE UPDATE ON nft_drops
  FOR EACH ROW
  EXECUTE FUNCTION prevent_minted_count_client_update();

-- Recreate the update policy for users
CREATE POLICY "Users can update own drops" ON nft_drops
  FOR UPDATE 
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create a function to increment minted_count (server-side only, via RPC)
-- This function will only be callable from server-side code with proper verification
CREATE OR REPLACE FUNCTION increment_drop_minted_count(drop_id UUID)
RETURNS VOID AS $$
DECLARE
  current_count INTEGER;
  max_supply INTEGER;
BEGIN
  -- Get current count and supply
  SELECT minted_count, supply INTO current_count, max_supply
  FROM nft_drops
  WHERE id = drop_id;
  
  -- Check if drop exists
  IF current_count IS NULL THEN
    RAISE EXCEPTION 'Drop not found';
  END IF;
  
  -- Validate we don't exceed supply
  IF current_count >= max_supply THEN
    RAISE EXCEPTION 'Drop is already fully minted';
  END IF;
  
  -- Increment count
  UPDATE nft_drops
  SET minted_count = current_count + 1,
      updated_at = NOW()
  WHERE id = drop_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Revoke public access to the function
-- Only allow service_role (server-side) to call it
REVOKE ALL ON FUNCTION increment_drop_minted_count(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION increment_drop_minted_count(UUID) FROM authenticated;
REVOKE ALL ON FUNCTION increment_drop_minted_count(UUID) FROM anon;

-- Grant execute to service_role only (server-side)
-- Note: This requires service_role key which should only be used server-side
-- We'll handle this differently - the function won't be callable from client
-- Instead, we'll use the /api/drops/mint-proof endpoint for all updates

COMMENT ON FUNCTION increment_drop_minted_count(UUID) IS 
  'Server-side only function to increment minted_count. Should not be called directly from client. Use /api/drops/mint-proof endpoint instead.';

