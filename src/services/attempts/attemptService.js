import { requireSupabase } from '../supabase/client';

export async function startOrResumeAttempt({ examId, sessionId = null }) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('start_exam_attempt', {
    p_exam_id: examId,
    p_session_id: sessionId,
  });
  if (error) throw error;
  return data;
}

export async function loadAttemptProgress(attemptId) {
  const supabase = requireSupabase();
  const [attemptRes, answersRes, writingRes] = await Promise.all([
    supabase.from('exam_attempts').select('*').eq('id', attemptId).single(),
    supabase.from('student_answers').select('*').eq('attempt_id', attemptId),
    supabase.from('writing_submissions').select('*').eq('attempt_id', attemptId),
  ]);

  if (attemptRes.error) throw attemptRes.error;
  if (answersRes.error) throw answersRes.error;
  if (writingRes.error) throw writingRes.error;

  return {
    attempt: attemptRes.data,
    answers: answersRes.data || [],
    writingSubmissions: writingRes.data || [],
  };
}

export async function saveStudentAnswer({ attemptId, questionId, answerValue, isFlagged = false }) {
  const supabase = requireSupabase();
  const { error } = await supabase.rpc('save_student_answer', {
    p_attempt_id: attemptId,
    p_question_id: questionId,
    p_answer_value: answerValue,
    p_is_flagged: isFlagged,
  });
  if (error) throw error;
}

export async function saveWritingSubmission({ attemptId, taskId, responseText, wordCount }) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('save_writing_submission', {
    p_attempt_id: attemptId,
    p_task_id: taskId,
    p_response_text: responseText,
    p_word_count: wordCount,
  });
  if (error) throw error;
  return data;
}

export async function updateAttemptCurrentSection(attemptId, sectionType) {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('exam_attempts')
    .update({ current_section: sectionType })
    .eq('id', attemptId)
    .eq('status', 'in_progress');
  if (error) throw error;
}

export async function submitExamAttempt({ attemptId, isAuto = false }) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('submit_exam_attempt', {
    p_attempt_id: attemptId,
    p_is_auto: isAuto,
  });
  if (error) throw error;
  return data;
}
