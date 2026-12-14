import { requireSupabase } from '../supabase/client';

export async function joinSessionByCode(accessCode) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('join_session_by_code', {
    p_access_code: accessCode.trim().toUpperCase(),
  });
  if (error) throw error;
  return data;
}

export async function fetchTeacherSessions(teacherId, isAdmin = false) {
  const supabase = requireSupabase();
  let query = supabase
    .from('exam_sessions')
    .select(
      `
      *,
      exams:exam_id (id, title, test_format, exam_mode),
      session_participants (id, student_id, status, joined_at)
    `
    )
    .order('starts_at', { ascending: false });

  if (!isAdmin && teacherId) {
    query = query.eq('created_by', teacherId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function createExamSession(payload) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('exam_sessions')
    .insert({
      ...payload,
      access_code: payload.access_code.trim().toUpperCase(),
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateSessionStatus(sessionId, status) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('exam_sessions')
    .update({ status })
    .eq('id', sessionId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchSessionParticipants(sessionId) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('session_participants')
    .select(
      `
      *,
      profiles:student_id (id, full_name, email)
    `
    )
    .eq('session_id', sessionId)
    .order('joined_at', { ascending: true });
  if (error) throw error;
  return data || [];
}
