-- Security Fix: Remove direct SELECT access for activity creators
-- This prevents malicious creators from querying phone numbers directly
-- They must use the security definer function which properly filters sensitive data

-- Drop the vulnerable policy that allows creators to SELECT all fields
DROP POLICY IF EXISTS "Activity creators can view registrations for their activities" ON public.registrations;

-- The remaining policies are secure:
-- 1. "Users can view own registrations only" - users can see their own data
-- 2. "insert own registration" - users can only register themselves
-- 3. "delete own registration" - users can only cancel their own registrations

-- Activity creators must use get_activity_registrations_for_creator() function
-- which properly excludes phone numbers and logs access for audit trails