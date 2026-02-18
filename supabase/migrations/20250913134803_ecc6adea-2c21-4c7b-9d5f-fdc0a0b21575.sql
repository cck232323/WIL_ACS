-- Fix search_path for security
CREATE OR REPLACE FUNCTION public.notify_activity_comment()
RETURNS TRIGGER AS $$
BEGIN
  -- Notify activity creator when someone comments on their activity
  INSERT INTO public.notifications (
    user_id,
    type,
    title,
    message,
    related_id,
    related_type,
    data
  )
  SELECT 
    a.creator_id,
    'activity_comment',
    'New comment on your activity',
    p.display_name || ' commented on "' || a.title || '"',
    NEW.id,
    'comment',
    jsonb_build_object(
      'activity_id', NEW.activity_id,
      'comment_id', NEW.id,
      'commenter_name', p.display_name,
      'activity_title', a.title
    )
  FROM activities a
  LEFT JOIN profiles p ON p.id = NEW.user_id
  WHERE a.id = NEW.activity_id 
    AND a.creator_id != NEW.user_id;

  -- Notify other participants registered for the same activity
  INSERT INTO public.notifications (
    user_id,
    type,
    title,
    message,
    related_id,
    related_type,
    data
  )
  SELECT DISTINCT
    r.user_id,
    'activity_comment',
    'New activity discussion',
    p.display_name || ' commented on "' || a.title || '"',
    NEW.id,
    'comment',
    jsonb_build_object(
      'activity_id', NEW.activity_id,
      'comment_id', NEW.id,
      'commenter_name', p.display_name,
      'activity_title', a.title
    )
  FROM registrations r
  JOIN activities a ON a.id = r.activity_id
  LEFT JOIN profiles p ON p.id = NEW.user_id
  WHERE r.activity_id = NEW.activity_id 
    AND r.user_id != NEW.user_id
    AND r.user_id != (SELECT creator_id FROM activities WHERE id = NEW.activity_id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Fix search_path for comment reply function
CREATE OR REPLACE FUNCTION public.notify_comment_reply()
RETURNS TRIGGER AS $$
BEGIN
  -- Only notify for replies (not top-level comments)
  IF NEW.parent_comment_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      user_id,
      type,
      title,
      message,
      related_id,
      related_type,
      data
    )
    SELECT 
      c.user_id,
      'comment_reply',
      'Someone replied to your comment',
      p.display_name || ' replied to your comment',
      NEW.id,
      'comment',
      jsonb_build_object(
        'activity_id', NEW.activity_id,
        'parent_comment_id', NEW.parent_comment_id,
        'reply_id', NEW.id,
        'replier_name', p.display_name
      )
    FROM comments c
    LEFT JOIN profiles p ON p.id = NEW.user_id
    WHERE c.id = NEW.parent_comment_id 
      AND c.user_id != NEW.user_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;