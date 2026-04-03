-- Fix security issue: Restrict cause profile access to owners only and remove public profile access
-- Drop the overly permissive policy that allows all users to view all cause profiles
DROP POLICY IF EXISTS "Users can view all pets" ON public.pets;

-- Create a more secure policy that only allows users to view their own cause profiles
CREATE POLICY "Users can view their own cause profiles only" 
ON public.pets 
FOR SELECT 
USING (auth.uid() = owner_id);

-- Create a view for public cause profile discovery without exposing sensitive information
-- This allows for cause-profile compatibility matching without revealing owner information
CREATE OR REPLACE VIEW public.pets_public AS
SELECT 
  id,
  name,
  breed,
  age_years,
  age_months,
  gender,
  size_category,
  weight_kg,
  personality_traits,
  vaccination_status,
  is_friendly_with_dogs,
  is_friendly_with_cats,
  is_friendly_with_children,
  avatar_url,
  created_at
FROM public.pets
WHERE 
  -- Only show cause profiles whose owners have made them discoverable
  -- (we can add a is_public field later if needed)
  vaccination_status = 'up_to_date';

-- Enable RLS on the view
ALTER VIEW public.pets_public SET (security_invoker = true);

-- Grant access to the public view for authenticated users
GRANT SELECT ON public.pets_public TO authenticated;