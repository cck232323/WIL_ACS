
-- Fix security definer view
DROP VIEW IF EXISTS public.pets_public;
CREATE VIEW public.pets_public WITH (security_invoker = true) AS
SELECT id, name, breed, age_years, age_months, gender, size_category, personality_traits,
       vaccination_status, is_friendly_with_dogs, is_friendly_with_cats, is_friendly_with_children,
       avatar_url, created_at
FROM public.pets;

-- Fix function search_path
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
