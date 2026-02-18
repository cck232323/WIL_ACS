-- Fix profiles table security: Allow authenticated users to read profiles while blocking public access
DROP POLICY IF EXISTS "read profiles" ON public.profiles;

-- Create new policy that allows only authenticated users to read profiles
CREATE POLICY "Authenticated users can read profiles" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() IS NOT NULL);