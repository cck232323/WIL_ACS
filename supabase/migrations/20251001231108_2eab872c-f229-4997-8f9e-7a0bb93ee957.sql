-- Add RLS policy to allow activity creators to view registrations for their activities
-- This is necessary for activity management and emergency contact purposes
CREATE POLICY "Activity creators can view registrations for their activities"
ON public.registrations
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.activities
    WHERE activities.id = registrations.activity_id
    AND activities.creator_id = auth.uid()
  )
);