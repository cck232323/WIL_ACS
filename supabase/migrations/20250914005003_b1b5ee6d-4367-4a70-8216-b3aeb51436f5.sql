-- Fix security issue: Protect sensitive registration data from activity creators

-- Drop the existing overly permissive policy that allows activity creators to see all registration data
DROP POLICY IF EXISTS "Users can view own registrations or registrations for their act" ON public.registrations;

-- Create new restrictive policy - users can only see their own full registration details
CREATE POLICY "Users can view own registrations only" 
ON public.registrations
FOR SELECT 
USING (auth.uid() = user_id);

-- Create a security definer function for activity creators to get basic registration info only
CREATE OR REPLACE FUNCTION public.get_activity_registrations_for_creator(activity_id_param uuid)
RETURNS TABLE (
  id uuid,
  activity_id uuid,
  user_id uuid,
  owner_name text,
  created_at timestamptz,
  display_name text,
  username text
) 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Check if the current user is the activity creator
  IF NOT EXISTS (
    SELECT 1 FROM public.activities a 
    WHERE a.id = activity_id_param AND a.creator_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Unauthorized: You are not the creator of this activity';
  END IF;
  
  -- Return basic registration info without sensitive data (no phone, emergency_contact, special_notes)
  RETURN QUERY
  SELECT 
    r.id,
    r.activity_id,
    r.user_id,
    r.owner_name,
    r.created_at,
    p.display_name,
    p.username
  FROM public.registrations r
  LEFT JOIN public.profiles p ON p.id = r.user_id
  WHERE r.activity_id = activity_id_param
  ORDER BY r.created_at ASC;
END;
$$;