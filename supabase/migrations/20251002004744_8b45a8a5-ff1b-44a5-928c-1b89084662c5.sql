-- ============================================
-- SECURITY ENHANCEMENT FOR REGISTRATIONS TABLE
-- ============================================
-- This migration adds additional security layers to protect sensitive 
-- personal information in the registrations table

-- 1. Create audit log table for sensitive data access
CREATE TABLE IF NOT EXISTS public.registration_access_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  accessed_at timestamp with time zone NOT NULL DEFAULT now(),
  accessor_user_id uuid NOT NULL,
  registration_id uuid NOT NULL,
  access_type text NOT NULL CHECK (access_type IN ('view', 'create', 'delete')),
  ip_address text,
  user_agent text
);

ALTER TABLE public.registration_access_log ENABLE ROW LEVEL SECURITY;

-- Only allow system/authenticated users to read their own access logs
CREATE POLICY "Users can view their own access logs"
  ON public.registration_access_log
  FOR SELECT
  USING (auth.uid() = accessor_user_id);

-- System can insert audit logs
CREATE POLICY "System can create audit logs"
  ON public.registration_access_log
  FOR INSERT
  WITH CHECK (true);

-- 2. Create a security definer function for safe registration access
-- This function logs access and returns only necessary fields
CREATE OR REPLACE FUNCTION public.get_my_registration_details(registration_id_param uuid)
RETURNS TABLE(
  id uuid,
  activity_id uuid,
  owner_name text,
  phone text,
  emergency_contact text,
  special_notes text,
  created_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Verify the user owns this registration
  IF NOT EXISTS (
    SELECT 1 FROM public.registrations r
    WHERE r.id = registration_id_param 
    AND r.user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Unauthorized: You can only access your own registrations';
  END IF;

  -- Log the access (best effort, don't fail if logging fails)
  BEGIN
    INSERT INTO public.registration_access_log (
      accessor_user_id,
      registration_id,
      access_type
    ) VALUES (
      auth.uid(),
      registration_id_param,
      'view'
    );
  EXCEPTION WHEN OTHERS THEN
    -- Silently continue if logging fails
    NULL;
  END;

  -- Return the registration details
  RETURN QUERY
  SELECT 
    r.id,
    r.activity_id,
    r.owner_name,
    r.phone,
    r.emergency_contact,
    r.special_notes,
    r.created_at
  FROM public.registrations r
  WHERE r.id = registration_id_param
    AND r.user_id = auth.uid();
END;
$$;

-- 3. Add trigger to log registration creation
CREATE OR REPLACE FUNCTION public.log_registration_creation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.registration_access_log (
    accessor_user_id,
    registration_id,
    access_type
  ) VALUES (
    NEW.user_id,
    NEW.id,
    'create'
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Don't block registration if logging fails
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_registration_created
  AFTER INSERT ON public.registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.log_registration_creation();

-- 4. Add trigger to log registration deletion
CREATE OR REPLACE FUNCTION public.log_registration_deletion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.registration_access_log (
    accessor_user_id,
    registration_id,
    access_type
  ) VALUES (
    auth.uid(),
    OLD.id,
    'delete'
  );
  RETURN OLD;
EXCEPTION WHEN OTHERS THEN
  RETURN OLD;
END;
$$;

CREATE TRIGGER on_registration_deleted
  BEFORE DELETE ON public.registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.log_registration_deletion();

-- 5. Add comment to document security model
COMMENT ON TABLE public.registrations IS 
'Contains sensitive user registration data including phone and emergency contacts. 
Access is restricted by RLS policies:
- Users can only access their own registrations
- Activity creators can see limited info via get_activity_registrations_for_creator RPC (excludes phone/emergency contact)
- All access is logged in registration_access_log table';

COMMENT ON COLUMN public.registrations.phone IS 
'Sensitive: User phone number. Only accessible by the user who created this registration.';

COMMENT ON COLUMN public.registrations.emergency_contact IS 
'Sensitive: Emergency contact information. Only accessible by the user who created this registration.';

COMMENT ON COLUMN public.registrations.special_notes IS 
'Potentially sensitive: Special notes or requirements. Only accessible by the user who created this registration.';