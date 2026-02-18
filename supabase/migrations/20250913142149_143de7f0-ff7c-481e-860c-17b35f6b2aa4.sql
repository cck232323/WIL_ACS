-- Fix the handle_new_user function to avoid username conflicts
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public 
AS $$
DECLARE
    base_username text;
    final_username text;
    counter integer := 0;
BEGIN
    -- Get base username from email or metadata
    base_username := COALESCE(NEW.raw_user_meta_data->>'username', LOWER(SPLIT_PART(NEW.email, '@', 1)));
    final_username := base_username;
    
    -- Check if username exists and increment until we find a unique one
    WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = final_username) LOOP
        counter := counter + 1;
        final_username := base_username || counter::text;
    END LOOP;
    
    -- Insert the profile with unique username
    INSERT INTO public.profiles (id, display_name, username)
    VALUES (
        NEW.id, 
        COALESCE(NEW.raw_user_meta_data->>'display_name', 'New User'),
        final_username
    );
    
    RETURN NEW;
EXCEPTION
    WHEN unique_violation THEN
        -- If there's still a race condition, try with a random suffix
        final_username := base_username || '_' || EXTRACT(EPOCH FROM NOW())::bigint::text;
        INSERT INTO public.profiles (id, display_name, username)
        VALUES (
            NEW.id, 
            COALESCE(NEW.raw_user_meta_data->>'display_name', 'New User'),
            final_username
        );
        RETURN NEW;
END;
$$;