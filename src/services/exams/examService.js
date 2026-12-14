import { requireSupabase } from '../supabase/client';

export async function fetchPublishedExams({ search = '', format = 'all', mode = 'all' } = {}) {
  const supabase = requireSupabase();
  let query = supabase
    .from('exams')
    .select(
      `
      id, title, description, category, test_format, exam_mode, difficulty,
      total_duration_minutes, listening_duration_minutes, reading_duration_minutes, writing_duration_minutes,
      total_max_score, passing_score, available_from, expires_at, max_attempts,
      ai_evaluation_enabled, manual_evaluation_enabled, results_publish_mode, created_at
    `
    )
    .eq('status', 'published')
    .order('created_at', { ascending: false });

  if (format !== 'all') {
    query = query.eq('test_format', format);
  }
  if (mode !== 'all') {
    query = query.eq('exam_mode', mode);
  }
  if (search.trim()) {
    query = query.or(`title.ilike.%${search.trim()}%,category.ilike.%${search.trim()}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function fetchExamOverview(examId) {
  const supabase = requireSupabase();
  const { data: exam, error } = await supabase
    .from('exams')
    .select('*')
    .eq('id', examId)
    .single();
  if (error) throw error;

  const { data: sections, error: secError } = await supabase
    .from('exam_sections')
    .select('id, section_type, title, instructions, duration_minutes, order_index')
    .eq('exam_id', examId)
    .order('order_index');
  if (secError) throw secError;

  return { exam, sections: sections || [] };
}

export async function fetchStudentAttempts(studentId) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('exam_attempts')
    .select(
      `
      id, exam_id, session_id, mode, status, started_at, server_deadline, submitted_at, time_spent_seconds,
      exams:exam_id (id, title, test_format, exam_mode),
      exam_results (*)
    `
    )
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function fetchStudentResultDetail(attemptId) {
  const supabase = requireSupabase();
  const { data: attempt, error } = await supabase
    .from('exam_attempts')
    .select(
      `
      *,
      exams:exam_id (id, title, test_format, exam_mode, total_max_score, passing_score, scoring_rules),
      exam_results (*),
      writing_submissions (
        *,
        writing_tasks (*),
        ai_evaluations (*),
        teacher_evaluations (*)
      )
    `
    )
    .eq('id', attemptId)
    .single();
  if (error) throw error;
  return attempt;
}
