import { requireSupabase } from '../supabase/client';

export async function fetchPendingWritingEvaluations() {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('writing_submissions')
    .select(
      `
      *,
      writing_tasks (*),
      exam_attempts!inner (
        id, exam_id, student_id, status, submitted_at,
        profiles:student_id (id, full_name, email),
        exams:exam_id (id, title, test_format, ai_evaluation_enabled)
      ),
      ai_evaluations (*),
      teacher_evaluations (*)
    `
    )
    .not('submitted_at', 'is', null)
    .order('submitted_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function requestAiWritingEvaluation({ submissionId, attemptId }) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.functions.invoke('evaluate-writing', {
    body: { submissionId, attemptId },
  });
  if (error) throw error;
  return data;
}

export async function saveTeacherEvaluation({
  submissionId,
  attemptId,
  evaluatorId,
  finalScore,
  criterionScores,
  feedback,
  status = 'draft',
}) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('teacher_evaluations')
    .upsert(
      {
        submission_id: submissionId,
        attempt_id: attemptId,
        evaluator_id: evaluatorId,
        final_score: finalScore,
        criterion_scores: criterionScores,
        feedback,
        status,
        approved_at: status === 'approved' || status === 'published' ? new Date().toISOString() : null,
      },
      { onConflict: 'submission_id' }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function finalizeAttemptEvaluation(attemptId) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('finalize_attempt_evaluation', {
    p_attempt_id: attemptId,
  });
  if (error) throw error;
  return data;
}
