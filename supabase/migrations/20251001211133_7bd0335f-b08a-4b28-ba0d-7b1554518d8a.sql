-- Phase 1: MVP Enhancement for Australian Market
-- Add Australian postcode, city, and activity type fields

-- Add new columns to activities table for Australian geo-location
ALTER TABLE public.activities 
ADD COLUMN IF NOT EXISTS postcode text,
ADD COLUMN IF NOT EXISTS city text,
ADD COLUMN IF NOT EXISTS state text,
ADD COLUMN IF NOT EXISTS activity_type text DEFAULT 'park';

-- Add check constraint for Australian states
ALTER TABLE public.activities
ADD CONSTRAINT valid_australian_state 
CHECK (state IS NULL OR state IN ('NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'));

-- Add check constraint for activity types
ALTER TABLE public.activities
ADD CONSTRAINT valid_activity_type
CHECK (activity_type IN ('park', 'beach', 'indoor', 'cafe', 'trail', 'dog_park', 'event', 'other'));

-- Create index for faster location-based queries
CREATE INDEX IF NOT EXISTS idx_activities_city ON public.activities(city);
CREATE INDEX IF NOT EXISTS idx_activities_postcode ON public.activities(postcode);
CREATE INDEX IF NOT EXISTS idx_activities_state ON public.activities(state);
CREATE INDEX IF NOT EXISTS idx_activities_type ON public.activities(activity_type);

-- Add latitude and longitude for Google Maps integration
ALTER TABLE public.activities
ADD COLUMN IF NOT EXISTS latitude numeric,
ADD COLUMN IF NOT EXISTS longitude numeric;

-- Add similar fields to groups table for location-based groups
ALTER TABLE public.groups
ADD COLUMN IF NOT EXISTS postcode text,
ADD COLUMN IF NOT EXISTS city text,
ADD COLUMN IF NOT EXISTS state text;

-- Add check constraint for Australian states on groups
ALTER TABLE public.groups
ADD CONSTRAINT valid_australian_state_groups
CHECK (state IS NULL OR state IN ('NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'));

-- Create index for groups location queries
CREATE INDEX IF NOT EXISTS idx_groups_city ON public.groups(city);
CREATE INDEX IF NOT EXISTS idx_groups_state ON public.groups(state);

-- Update RLS policies to include new fields in group posts view
-- (existing policies remain the same, just noting for completeness)