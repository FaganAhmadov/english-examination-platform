import { requireSupabase } from './client';

const BUCKET = 'exam-media';

export async function uploadExamMedia({ file, examId, folder = 'general' }) {
  const supabase = requireSupabase();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${examId}/${folder}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return {
    storagePath: path,
    publicUrl: data.publicUrl,
    fileName: file.name,
    mimeType: file.type,
  };
}

export async function deleteExamMedia(storagePath) {
  if (!storagePath) return;
  const supabase = requireSupabase();
  const { error } = await supabase.storage.from(BUCKET).remove([storagePath]);
  if (error) throw error;
}
