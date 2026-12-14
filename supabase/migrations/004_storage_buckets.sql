-- 004_storage_buckets.sql
-- Storage bucket for Listening audio and exam diagrams/images (Supabase Free Tier)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'exam-media',
  'exam-media',
  true,
  52428800, -- 50 MB max per file (Supabase free tier limit)
  ARRAY['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm', 'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']
)
ON CONFLICT (id) DO NOTHING;

-- Policies on storage.objects
CREATE POLICY "exam_media_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'exam-media');

CREATE POLICY "exam_media_staff_upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'exam-media'
    AND public.is_teacher_or_admin()
  );

CREATE POLICY "exam_media_staff_update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'exam-media'
    AND public.is_teacher_or_admin()
  );

CREATE POLICY "exam_media_staff_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'exam-media'
    AND public.is_teacher_or_admin()
  );
