-- Create notifications table
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('activity_comment', 'comment_reply', 'activity_registration')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  related_id UUID, -- Can be comment_id, activity_id, etc.
  related_type TEXT, -- 'comment', 'activity', etc.
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  data JSONB -- Additional metadata
);

-- Enable Row Level Security
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create policies for notifications
CREATE POLICY "Users can view their own notifications" 
ON public.notifications 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications" 
ON public.notifications 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Users can update their own notifications" 
ON public.notifications 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own notifications" 
ON public.notifications 
FOR DELETE 
USING (auth.uid() = user_id);

-- Add trigger for automatic timestamp updates
CREATE TRIGGER update_notifications_updated_at
BEFORE UPDATE ON public.notifications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to create notification for activity comments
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
    AND a.creator_id != NEW.user_id; -- Don't notify if commenting on own activity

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
    AND r.user_id != NEW.user_id -- Don't notify the commenter
    AND r.user_id != (SELECT creator_id FROM activities WHERE id = NEW.activity_id); -- Don't duplicate notification for creator

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to create notification for comment replies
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
      AND c.user_id != NEW.user_id; -- Don't notify if replying to own comment
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
CREATE TRIGGER trigger_notify_activity_comment
  AFTER INSERT ON public.comments
  FOR EACH ROW
  WHEN (NEW.parent_comment_id IS NULL) -- Only for top-level comments
  EXECUTE FUNCTION public.notify_activity_comment();

CREATE TRIGGER trigger_notify_comment_reply
  AFTER INSERT ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_comment_reply();

-- Add realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;