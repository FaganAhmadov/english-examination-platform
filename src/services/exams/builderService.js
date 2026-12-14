import { requireSupabase } from '../supabase/client';

export async function fetchTeacherExams(teacherId) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('exams')
    .select('*')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  // RLS already filters to exams created by or assigned to this teacher (or all if admin)
  return data || [];
}

export async function fetchExamForBuilder(examId) {
  const supabase = requireSupabase();
  const { data: exam, error: examError } = await supabase
    .from('exams')
    .select('*')
    .eq('id', examId)
    .single();
  if (examError) throw examError;

  const [sectionsRes, audioRes, passagesRes, groupsRes, questionsRes, writingRes, rubricsRes] =
    await Promise.all([
      supabase.from('exam_sections').select('*').eq('exam_id', examId).order('order_index'),
      supabase.from('audio_files').select('*').eq('exam_id', examId).order('order_index'),
      supabase.from('reading_passages').select('*').eq('exam_id', examId).order('order_index'),
      supabase.from('question_groups').select('*').eq('exam_id', examId).order('order_index'),
      supabase
        .from('questions')
        .select('*, question_options(*), question_answer_keys(*)')
        .eq('exam_id', examId)
        .order('order_index')
        .order('question_number'),
      supabase.from('writing_tasks').select('*').eq('exam_id', examId).order('order_index'),
      supabase.from('evaluation_rubrics').select('*').order('name'),
    ]);

  if (sectionsRes.error) throw sectionsRes.error;
  if (audioRes.error) throw audioRes.error;
  if (passagesRes.error) throw passagesRes.error;
  if (groupsRes.error) throw groupsRes.error;
  if (questionsRes.error) throw questionsRes.error;
  if (writingRes.error) throw writingRes.error;

  return {
    exam,
    sections: sectionsRes.data || [],
    audioFiles: audioRes.data || [],
    passages: passagesRes.data || [],
    questionGroups: groupsRes.data || [],
    questions: (questionsRes.data || []).map((q) => ({
      ...q,
      options: (q.question_options || []).sort((a, b) => a.order_index - b.order_index),
      answerKey: Array.isArray(q.question_answer_keys)
        ? q.question_answer_keys[0] || null
        : q.question_answer_keys || null,
    })),
    writingTasks: writingRes.data || [],
    rubrics: rubricsRes.data || [],
  };
}

export async function createExamWithDefaultSections(examPayload, userId) {
  const supabase = requireSupabase();
  const { data: exam, error } = await supabase
    .from('exams')
    .insert({ ...examPayload, created_by: userId })
    .select()
    .single();
  if (error) throw error;

  const mode = exam.exam_mode;
  const sectionsToCreate = [];
  if (mode === 'full_mock' || mode === 'listening') {
    sectionsToCreate.push({
      exam_id: exam.id,
      section_type: 'listening',
      title: 'Listening',
      instructions: 'Listen carefully to each recording and answer all questions.',
      order_index: 0,
      duration_minutes: exam.listening_duration_minutes || 30,
    });
  }
  if (mode === 'full_mock' || mode === 'reading') {
    sectionsToCreate.push({
      exam_id: exam.id,
      section_type: 'reading',
      title: 'Reading',
      instructions: 'Read the passages carefully and answer the questions on the right.',
      order_index: 1,
      duration_minutes: exam.reading_duration_minutes || 60,
    });
  }
  if (mode === 'full_mock' || mode === 'writing') {
    sectionsToCreate.push({
      exam_id: exam.id,
      section_type: 'writing',
      title: 'Writing',
      instructions: 'Complete all writing tasks within the recommended word counts.',
      order_index: 2,
      duration_minutes: exam.writing_duration_minutes || 60,
    });
  }

  if (sectionsToCreate.length > 0) {
    const { error: secErr } = await supabase.from('exam_sections').insert(sectionsToCreate);
    if (secErr) throw secErr;
  }

  return exam;
}

export async function updateExam(examId, updates) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('exams')
    .update(updates)
    .eq('id', examId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function archiveExam(examId) {
  return updateExam(examId, { status: 'archived' });
}

export async function deleteExam(examId) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('exams').delete().eq('id', examId);
  if (error) throw error;
}

export async function publishExam(examId) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('publish_exam_version', { p_exam_id: examId });
  if (error) throw error;
  return data;
}

export async function updateSection(sectionId, updates) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('exam_sections')
    .update(updates)
    .eq('id', sectionId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Audio Files
export async function createAudioFile(payload) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.from('audio_files').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function deleteAudioFile(id) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('audio_files').delete().eq('id', id);
  if (error) throw error;
}

// Reading Passages
export async function upsertReadingPassage(payload) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('reading_passages')
    .upsert(payload)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteReadingPassage(id) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('reading_passages').delete().eq('id', id);
  if (error) throw error;
}

// Question Groups
export async function upsertQuestionGroup(payload) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('question_groups')
    .upsert(payload)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteQuestionGroup(id) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('question_groups').delete().eq('id', id);
  if (error) throw error;
}

// Questions + Options + Answer Keys
export async function saveQuestionWithKey({ question, options = [], answerKey }) {
  const supabase = requireSupabase();
  const { data: savedQ, error: qErr } = await supabase
    .from('questions')
    .upsert(question)
    .select()
    .single();
  if (qErr) throw qErr;

  // Replace options cleanly
  await supabase.from('question_options').delete().eq('question_id', savedQ.id);
  if (options.length > 0) {
    const { error: optErr } = await supabase.from('question_options').insert(
      options.map((opt, idx) => ({
        question_id: savedQ.id,
        label: opt.label || String.fromCharCode(65 + idx),
        option_text: opt.option_text,
        order_index: idx,
      }))
    );
    if (optErr) throw optErr;
  }

  // Save isolated answer key
  if (answerKey) {
    const { error: keyErr } = await supabase.from('question_answer_keys').upsert(
      {
        question_id: savedQ.id,
        exam_id: savedQ.exam_id,
        accepted_answers: answerKey.accepted_answers || [],
        case_sensitive: Boolean(answerKey.case_sensitive),
        normalize_whitespace: answerKey.normalize_whitespace !== false,
        matching_rules: answerKey.matching_rules || {},
      },
      { onConflict: 'question_id' }
    );
    if (keyErr) throw keyErr;
  }

  return savedQ;
}

export async function deleteQuestion(id) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('questions').delete().eq('id', id);
  if (error) throw error;
}

// Writing Tasks
export async function upsertWritingTask(payload) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('writing_tasks')
    .upsert(payload)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteWritingTask(id) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('writing_tasks').delete().eq('id', id);
  if (error) throw error;
}
