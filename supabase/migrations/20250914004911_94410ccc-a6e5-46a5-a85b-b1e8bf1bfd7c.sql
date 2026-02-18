-- Fix security issue: Create view and policies to protect sensitive registration data

-- Create a view for activity creators that excludes sensitive personal data
CREATE OR REPLACE VIEW public.activity_registrations_summary AS
SELECT 
  r.id,
  r.activity_id,
  r.user_id,
  r.owner_name,
  r.created_at,
  -- Only include basic profile information, not sensitive contact details
  p.display_name,
  p.username
FROM public.registrations r
LEFT JOIN public.profiles p ON p.id = r.user_id;

-- Enable RLS on the view
ALTER VIEW public.activity_registrations_summary SET (security_barrier = true);

-- Create RLS policy for the summary view
CREATE POLICY "Activity creators can view registration summary" 
ON public.activity_registrations_summary
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.activities a 
    WHERE a.id = activity_id AND a.creator_id = auth.uid()
  ) 
  OR auth.uid() = user_id
);

-- Update the existing registrations table RLS policy to be more restrictive
-- Drop the existing overly permissive policy
DROP POLICY IF EXISTS "Users can view own registrations or registrations for their act" ON public.registrations;

-- Create new restrictive policy - users can only see their own registration details
CREATE POLICY "Users can view own registrations only" 
ON public.registrations
FOR SELECT 
USING (auth.uid() = user_id);

-- Create a separate policy for activity creators to see only basic registration info
-- This will be used through a security definer function instead of direct access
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
  
  -- Return basic registration info without sensitive data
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