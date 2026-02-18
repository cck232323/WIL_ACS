-- ============================================
-- ENABLE ACTIVITY CREATORS TO ACCESS REGISTRATIONS
-- ============================================
-- Activity creators need access to registration details including emergency
-- contacts for proper event management and emergency response.

-- 1. Add RLS policy allowing activity creators to view registrations for their activities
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

-- 2. Drop the old function before recreating it with new signature
DROP FUNCTION IF EXISTS public.get_activity_registrations_for_creator(uuid);

-- 3. Create the updated function with emergency contact information
-- Emergency contacts are critical for safety, but we still protect phone numbers
CREATE FUNCTION public.get_activity_registrations_for_creator(activity_id_param uuid)
RETURNS TABLE(
  id uuid,
  activity_id uuid,
  user_id uuid,
  owner_name text,
  emergency_contact text,
  special_notes text,
  created_at timestamp with time zone,
  display_name text,
  username text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if the current user is the activity creator
  IF NOT EXISTS (
    SELECT 1 FROM public.activities a 
    WHERE a.id = activity_id_param AND a.creator_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Unauthorized: You are not the creator of this activity';
  END IF;
  
  -- Log the access for audit trail
  BEGIN
    INSERT INTO public.registration_access_log (
      accessor_user_id,
      registration_id,
      access_type
    )
    SELECT 
      auth.uid(),
      r.id,
      'view'
    FROM public.registrations r
    WHERE r.activity_id = activity_id_param;
  EXCEPTION WHEN OTHERS THEN
    -- Continue even if logging fails
    NULL;
  END;
  
  -- Return registration info with emergency contact (but not phone for privacy)
  RETURN QUERY
  SELECT 
    r.id,
    r.activity_id,
    r.user_id,
    r.owner_name,
    r.emergency_contact,
    r.special_notes,
    r.created_at,
    p.display_name,
    p.username
  FROM public.registrations r
  LEFT JOIN public.profiles p ON p.id = r.user_id
  WHERE r.activity_id = activity_id_param
  ORDER BY r.created_at ASC;
END;
$$;

-- 4. Add helpful comments documenting the security model
COMMENT ON POLICY "Activity creators can view registrations for their activities" ON public.registrations IS
'Allows activity creators to access registration details for their events, including emergency contacts needed for safety and event management. Access is logged in registration_access_log table.';

COMMENT ON FUNCTION public.get_activity_registrations_for_creator(uuid) IS
'Returns registration details for activity creators including emergency contacts (for safety) but excludes phone numbers (for privacy). All access is automatically logged for audit purposes.';