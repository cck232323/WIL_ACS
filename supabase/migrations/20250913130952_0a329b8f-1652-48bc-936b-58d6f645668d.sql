-- Fix security vulnerability: Restrict access to registration data
-- Users should only see their own registrations or registrations for activities they created

-- Drop the existing overly permissive policy
DROP POLICY IF EXISTS "read registrations" ON public.registrations;

-- Create a secure policy that allows:
-- 1. Users to see their own registrations
-- 2. Activity creators to see registrations for their activities
CREATE POLICY "Users can view own registrations or registrations for their activities"
ON public.registrations
FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id OR
  EXISTS (
    SELECT 1 FROM public.activities 
    WHERE activities.id = registrations.activity_id 
    AND activities.creator_id = auth.uid()
  )
);