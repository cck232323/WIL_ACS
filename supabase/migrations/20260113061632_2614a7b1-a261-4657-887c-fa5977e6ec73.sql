-- Create storage bucket for activity images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'activity-images',
  'activity-images',
  true,
  5242880, -- 5MB
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Create storage bucket for group images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'group-images',
  'group-images',
  true,
  5242880, -- 5MB
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for activity-images bucket
CREATE POLICY "Anyone can view activity images"
ON storage.objects FOR SELECT
USING (bucket_id = 'activity-images');

CREATE POLICY "Authenticated users can upload activity images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'activity-images' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete their own activity images"
ON storage.objects FOR DELETE
USING (bucket_id = 'activity-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- RLS policies for group-images bucket
CREATE POLICY "Anyone can view group images"
ON storage.objects FOR SELECT
USING (bucket_id = 'group-images');

CREATE POLICY "Authenticated users can upload group images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'group-images' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete their own group images"
ON storage.objects FOR DELETE
USING (bucket_id = 'group-images' AND auth.uid()::text = (storage.foldername(name))[1]);