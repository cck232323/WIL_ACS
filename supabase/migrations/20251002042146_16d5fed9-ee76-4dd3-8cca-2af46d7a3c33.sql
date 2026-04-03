-- Security Fix: Restrict access to pets_public view
-- Control who can query the view using PostgreSQL permissions

-- Revoke all permissions from public and anonymous users
REVOKE ALL ON public.pets_public FROM PUBLIC;
REVOKE ALL ON public.pets_public FROM anon;

-- Grant SELECT only to authenticated users
-- This ensures only logged-in users can discover cause profiles for activity matching
GRANT SELECT ON public.pets_public TO authenticated;

-- Add security documentation
COMMENT ON VIEW public.pets_public IS 'Public view of cause profiles for discovery and matching. Accessible only to authenticated users. Excludes sensitive owner information for privacy.';