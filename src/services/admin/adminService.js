import { requireSupabase } from '../supabase/client';

export async function fetchAdminAnalytics() {
  const supabase = requireSupabase();
  const [profilesRes, examsRes, sessionsRes, attemptsRes, resultsRes, pendingWritingRes] =
    await Promise.all([
      supabase.from('profiles').select('id, role, status'),
      supabase.from('exams').select('id, status'),
      supabase.from('exam_sessions').select('id, status'),
      supabase.from('exam_attempts').select('id, status'),
      supabase.from('exam_results').select('percentage, status'),
      supabase.from('exam_attempts').select('id').eq('status', 'under_evaluation'),
    ]);

  const profiles = profilesRes.data || [];
  const exams = examsRes.data || [];
  const sessions = sessionsRes.data || [];
  const attempts = attemptsRes.data || [];
  const results = resultsRes.data || [];

  const avgScore =
    results.length > 0
      ? Math.round(
          (results.reduce((sum, r) => sum + Number(r.percentage || 0), 0) / results.length) * 10
        ) / 10
      : 0;

  return {
    totalStudents: profiles.filter((p) => p.role === 'student').length,
    totalTeachers: profiles.filter((p) => p.role === 'teacher').length,
    totalExams: exams.length,
    publishedExams: exams.filter((e) => e.status === 'published').length,
    draftExams: exams.filter((e) => e.status === 'draft').length,
    activeSessions: sessions.filter((s) => s.status === 'active' || s.status === 'scheduled').length,
    totalAttempts: attempts.length,
    completedAttempts: attempts.filter((a) =>
      ['submitted', 'under_evaluation', 'evaluated', 'published'].includes(a.status)
    ).length,
    pendingEvaluations: (pendingWritingRes.data || []).length,
    averagePercentage: avgScore,
  };
}

export async function fetchAllUsers() {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function updateUserRole(userId, role) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateUserStatus(userId, status) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .update({ status })
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchAllExamsAdmin() {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('exams')
    .select(
      `
      *,
      creator:created_by (id, full_name, email),
      teacher_assignments (id, teacher_id, profiles:teacher_id (id, full_name, email))
    `
    )
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function assignTeacherToExam(examId, teacherId, assignedBy) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('teacher_assignments')
    .upsert({ exam_id: examId, teacher_id: teacherId, assigned_by: assignedBy })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function removeTeacherAssignment(assignmentId) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('teacher_assignments').delete().eq('id', assignmentId);
  if (error) throw error;
}

export async function fetchPlatformSettings() {
  const supabase = requireSupabase();
  const { data, error } = await supabase.from('platform_settings').select('*');
  if (error) throw error;
  const map = {};
  (data || []).forEach((row) => {
    map[row.key] = row.value;
  });
  return map;
}

export async function updatePlatformSetting(key, value, userId) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('platform_settings')
    .upsert({ key, value, updated_by: userId })
    .select()
    .single();
  if (error) throw error;
  return data;
}
