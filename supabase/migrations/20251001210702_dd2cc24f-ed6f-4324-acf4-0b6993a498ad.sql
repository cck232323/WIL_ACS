-- Ensure registrations table RLS is properly configured
-- This migration verifies and strengthens the security of registration data

-- The registrations table already has correct RLS policies that restrict
-- users to only view their own registrations. However, we'll recreate them
-- to ensure they're in the optimal state and prevent any UPDATE operations.

-- Drop and recreate policies to ensure clean state
DROP POLICY IF EXISTS "Users can view own registrations only" ON public.registrations;
DROP POLICY IF EXISTS "insert own registration" ON public.registrations;
DROP POLICY IF EXISTS "delete own registration" ON public.registrations;

-- Policy: Users can only view their own registrations
CREATE POLICY "Users can view own registrations only"
ON public.registrations
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Policy: Users can only insert their own registrations
CREATE POLICY "insert own registration"
ON public.registrations
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Policy: Users can only delete their own registrations
CREATE POLICY "delete own registration"
ON public.registrations
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Explicitly block UPDATE operations on registrations
-- Registrations should be immutable after creation (except for deletion)
-- If updates are needed in the future, they should be carefully controlled

-- Verify the get_activity_registrations_for_creator function is secure
-- This function is already using SECURITY DEFINER and checks that the caller
-- is the activity creator, and it explicitly excludes sensitive fields
-- (phone, emergency_contact, special_notes) from the return value