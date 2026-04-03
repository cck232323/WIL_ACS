-- Add participation requirement fields to activities table (legacy column names)
ALTER TABLE public.activities
ADD COLUMN allowed_pet_sizes TEXT[] DEFAULT NULL,
ADD COLUMN required_vaccination_status TEXT DEFAULT NULL,
ADD COLUMN pet_type_restrictions TEXT[] DEFAULT NULL,
ADD COLUMN social_requirements JSONB DEFAULT NULL;

-- Add participation requirement fields to groups table (legacy column names)
ALTER TABLE public.groups
ADD COLUMN allowed_pet_sizes TEXT[] DEFAULT NULL,
ADD COLUMN required_vaccination_status TEXT DEFAULT NULL,
ADD COLUMN pet_type_restrictions TEXT[] DEFAULT NULL,
ADD COLUMN social_requirements JSONB DEFAULT NULL;

-- Add comments for documentation
COMMENT ON COLUMN public.activities.allowed_pet_sizes IS 'Array of allowed scope levels: small, medium, large, extra_large';
COMMENT ON COLUMN public.activities.required_vaccination_status IS 'Required vaccination status: up_to_date, partial, none, not_required';
COMMENT ON COLUMN public.activities.pet_type_restrictions IS 'Array of allowed profile types, empty means all allowed';
COMMENT ON COLUMN public.activities.social_requirements IS 'JSON object with keys: friendly_with_dogs, friendly_with_cats, friendly_with_children (boolean)';

COMMENT ON COLUMN public.groups.allowed_pet_sizes IS 'Array of allowed scope levels: small, medium, large, extra_large';
COMMENT ON COLUMN public.groups.required_vaccination_status IS 'Required vaccination status: up_to_date, partial, none, not_required';
COMMENT ON COLUMN public.groups.pet_type_restrictions IS 'Array of allowed profile types, empty means all allowed';
COMMENT ON COLUMN public.groups.social_requirements IS 'JSON object with keys: friendly_with_dogs, friendly_with_cats, friendly_with_children (boolean)';