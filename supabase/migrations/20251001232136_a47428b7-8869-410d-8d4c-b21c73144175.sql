-- Remove the RLS policy that exposes sensitive contact information to activity creators
-- The secure RPC function 'get_activity_registrations_for_creator' already provides
-- appropriate access to registration data without exposing phone numbers and emergency contacts
DROP POLICY IF EXISTS "Activity creators can view registrations for their activities" ON public.registrations;