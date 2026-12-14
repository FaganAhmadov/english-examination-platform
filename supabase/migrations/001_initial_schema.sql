-- 001_initial_schema.sql
-- Online English Examination Platform (LexisExam)
-- Normalized PostgreSQL schema for Supabase Free Tier

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Automatically create a student profile when a new user registers.
-- NEVER trust client-supplied role metadata on signup; always force 'student'.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'student'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. EVALUATION RUBRICS
CREATE TABLE IF NOT EXISTS public.evaluation_rubrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  task_type TEXT NOT NULL CHECK (task_type IN ('academic_task_1', 'academic_task_2', 'general_task_1', 'general_task_2', 'general')),
  criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
  max_score NUMERIC(5,2) NOT NULL DEFAULT 9.0,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. EXAMS
CREATE TABLE IF NOT EXISTS public.exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'IELTS Practice',
  test_format TEXT NOT NULL DEFAULT 'academic' CHECK (test_format IN ('academic', 'general_training')),
  exam_mode TEXT NOT NULL DEFAULT 'full_mock' CHECK (exam_mode IN ('full_mock', 'listening', 'reading', 'writing')),
  difficulty TEXT NOT NULL DEFAULT 'standard' CHECK (difficulty IN ('beginner', 'intermediate', 'standard', 'advanced')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  total_duration_minutes INTEGER NOT NULL DEFAULT 160 CHECK (total_duration_minutes > 0),
  listening_duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (listening_duration_minutes >= 0),
  reading_duration_minutes INTEGER NOT NULL DEFAULT 60 CHECK (reading_duration_minutes >= 0),
  writing_duration_minutes INTEGER NOT NULL DEFAULT 60 CHECK (writing_duration_minutes >= 0),
  total_max_score NUMERIC(6,2) NOT NULL DEFAULT 100,
  passing_score NUMERIC(6,2) NOT NULL DEFAULT 60,
  available_from TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  max_attempts INTEGER NOT NULL DEFAULT 0, -- 0 = unlimited
  navigation_rules JSONB NOT NULL DEFAULT '{"allow_question_jump": true, "allow_section_switch": true, "allow_answer_review": true}'::jsonb,
  scoring_rules JSONB NOT NULL DEFAULT '{"show_band_estimate": true, "release_objective_immediately": true}'::jsonb,
  ai_evaluation_enabled BOOLEAN NOT NULL DEFAULT false,
  manual_evaluation_enabled BOOLEAN NOT NULL DEFAULT true,
  results_publish_mode TEXT NOT NULL DEFAULT 'after_evaluation' CHECK (results_publish_mode IN ('immediate', 'after_evaluation', 'manual')),
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  current_version_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exams_status ON public.exams(status);
CREATE INDEX idx_exams_created_by ON public.exams(created_by);

CREATE TRIGGER trg_exams_updated_at
  BEFORE UPDATE ON public.exams
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. EXAM VERSIONS (Immutable published snapshots without answer keys)
CREATE TABLE IF NOT EXISTS public.exam_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1,
  snapshot JSONB NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (exam_id, version_number)
);

ALTER TABLE public.exams
  DROP CONSTRAINT IF EXISTS fk_exams_current_version,
  ADD CONSTRAINT fk_exams_current_version
  FOREIGN KEY (current_version_id) REFERENCES public.exam_versions(id) ON DELETE SET NULL;

-- 5. TEACHER ASSIGNMENTS
CREATE TABLE IF NOT EXISTS public.teacher_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (exam_id, teacher_id)
);

-- 6. EXAM SECTIONS
CREATE TABLE IF NOT EXISTS public.exam_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  section_type TEXT NOT NULL CHECK (section_type IN ('listening', 'reading', 'writing')),
  title TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  order_index INTEGER NOT NULL DEFAULT 0,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  playback_rules JSONB NOT NULL DEFAULT '{"max_plays": 1, "allow_pause": true, "allow_seek": false}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exam_sections_exam ON public.exam_sections(exam_id, order_index);

-- 7. AUDIO FILES (Listening)
CREATE TABLE IF NOT EXISTS public.audio_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  section_id UUID NOT NULL REFERENCES public.exam_sections(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  duration_seconds INTEGER,
  max_plays INTEGER NOT NULL DEFAULT 1,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audio_files_section ON public.audio_files(section_id, order_index);

-- 8. READING PASSAGES
CREATE TABLE IF NOT EXISTS public.reading_passages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  section_id UUID NOT NULL REFERENCES public.exam_sections(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  paragraphs JSONB NOT NULL DEFAULT '[]'::jsonb,
  media_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reading_passages_section ON public.reading_passages(section_id, order_index);

-- 9. QUESTION GROUPS
CREATE TABLE IF NOT EXISTS public.question_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  section_id UUID NOT NULL REFERENCES public.exam_sections(id) ON DELETE CASCADE,
  passage_id UUID REFERENCES public.reading_passages(id) ON DELETE CASCADE,
  audio_file_id UUID REFERENCES public.audio_files(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '',
  instructions TEXT NOT NULL DEFAULT '',
  question_type TEXT NOT NULL,
  shared_context JSONB NOT NULL DEFAULT '{}'::jsonb, -- e.g. word bank, headings list, diagram URL
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_question_groups_section ON public.question_groups(section_id, order_index);

-- 10. QUESTIONS
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  section_id UUID NOT NULL REFERENCES public.exam_sections(id) ON DELETE CASCADE,
  group_id UUID NOT NULL REFERENCES public.question_groups(id) ON DELETE CASCADE,
  question_number INTEGER NOT NULL DEFAULT 1,
  question_type TEXT NOT NULL,
  prompt TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  points NUMERIC(5,2) NOT NULL DEFAULT 1.0 CHECK (points >= 0),
  requires_manual_review BOOLEAN NOT NULL DEFAULT false,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_questions_group ON public.questions(group_id, order_index);
CREATE INDEX idx_questions_exam ON public.questions(exam_id, question_number);

-- 11. QUESTION OPTIONS (for MCQ / Matching)
CREATE TABLE IF NOT EXISTS public.question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'A',
  option_text TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_question_options_q ON public.question_options(question_id, order_index);

-- 12. QUESTION ANSWER KEYS (STRICTLY PROTECTED BY RLS — NEVER EXPOSED TO STUDENTS)
CREATE TABLE IF NOT EXISTS public.question_answer_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL UNIQUE REFERENCES public.questions(id) ON DELETE CASCADE,
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  accepted_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  case_sensitive BOOLEAN NOT NULL DEFAULT false,
  normalize_whitespace BOOLEAN NOT NULL DEFAULT true,
  matching_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. WRITING TASKS
CREATE TABLE IF NOT EXISTS public.writing_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  section_id UUID NOT NULL REFERENCES public.exam_sections(id) ON DELETE CASCADE,
  task_number INTEGER NOT NULL DEFAULT 1 CHECK (task_number IN (1, 2)),
  task_type TEXT NOT NULL CHECK (task_type IN ('academic_task_1', 'academic_task_2', 'general_task_1', 'general_task_2')),
  title TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL DEFAULT '',
  prompt TEXT NOT NULL DEFAULT '',
  media_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  min_words INTEGER NOT NULL DEFAULT 150,
  max_words INTEGER,
  time_allocation_minutes INTEGER NOT NULL DEFAULT 20,
  max_score NUMERIC(5,2) NOT NULL DEFAULT 9.0,
  rubric_id UUID REFERENCES public.evaluation_rubrics(id) ON DELETE SET NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_writing_tasks_section ON public.writing_tasks(section_id, order_index);

-- 14. EXAM MEDIA
CREATE TABLE IF NOT EXISTS public.exam_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'audio', 'diagram', 'chart')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. EXAM SESSIONS (Group Examinations)
CREATE TABLE IF NOT EXISTS public.exam_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  exam_version_id UUID REFERENCES public.exam_versions(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  access_code TEXT NOT NULL UNIQUE,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60 CHECK (duration_minutes > 0),
  max_capacity INTEGER NOT NULL DEFAULT 50 CHECK (max_capacity > 0),
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'active', 'completed', 'cancelled')),
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exam_sessions_code ON public.exam_sessions(access_code);
CREATE INDEX idx_exam_sessions_status ON public.exam_sessions(status);

-- 16. SESSION PARTICIPANTS
CREATE TABLE IF NOT EXISTS public.session_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.exam_sessions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'joined' CHECK (status IN ('joined', 'in_progress', 'submitted', 'expired')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, student_id)
);

-- 17. EXAM ATTEMPTS (Server-Authoritative Timing & Snapshotted Version)
CREATE TABLE IF NOT EXISTS public.exam_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  exam_version_id UUID REFERENCES public.exam_versions(id) ON DELETE SET NULL,
  session_id UUID REFERENCES public.exam_sessions(id) ON DELETE SET NULL,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mode TEXT NOT NULL DEFAULT 'individual' CHECK (mode IN ('individual', 'group')),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (
    status IN ('not_started', 'in_progress', 'submitted', 'expired', 'under_evaluation', 'evaluated', 'published')
  ),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_deadline TIMESTAMPTZ NOT NULL,
  submitted_at TIMESTAMPTZ,
  current_section TEXT DEFAULT 'listening',
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  version_snapshot JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exam_attempts_student ON public.exam_attempts(student_id, created_at DESC);
CREATE INDEX idx_exam_attempts_session ON public.exam_attempts(session_id);
CREATE INDEX idx_exam_attempts_exam ON public.exam_attempts(exam_id);

CREATE TRIGGER trg_exam_attempts_updated_at
  BEFORE UPDATE ON public.exam_attempts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 18. STUDENT ANSWERS
CREATE TABLE IF NOT EXISTS public.student_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  answer_value JSONB NOT NULL DEFAULT '""'::jsonb,
  is_flagged BOOLEAN NOT NULL DEFAULT false,
  is_correct BOOLEAN,
  score_awarded NUMERIC(5,2),
  needs_manual_review BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX idx_student_answers_attempt ON public.student_answers(attempt_id);

-- 19. WRITING SUBMISSIONS
CREATE TABLE IF NOT EXISTS public.writing_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES public.writing_tasks(id) ON DELETE CASCADE,
  response_text TEXT NOT NULL DEFAULT '',
  word_count INTEGER NOT NULL DEFAULT 0,
  submitted_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (attempt_id, task_id)
);

CREATE INDEX idx_writing_submissions_attempt ON public.writing_submissions(attempt_id);

-- 20. AI EVALUATIONS
CREATE TABLE IF NOT EXISTS public.ai_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.writing_submissions(id) ON DELETE CASCADE,
  attempt_id UUID NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'unconfigured',
  model TEXT NOT NULL DEFAULT '',
  suggested_score NUMERIC(4,2),
  criterion_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  grammar_feedback TEXT NOT NULL DEFAULT '',
  vocabulary_feedback TEXT NOT NULL DEFAULT '',
  strengths JSONB NOT NULL DEFAULT '[]'::jsonb,
  weaknesses JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
  raw_response JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 21. TEACHER EVALUATIONS (Overrides AI; maintains approval history)
CREATE TABLE IF NOT EXISTS public.teacher_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL UNIQUE REFERENCES public.writing_submissions(id) ON DELETE CASCADE,
  attempt_id UUID NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
  evaluator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  final_score NUMERIC(4,2) NOT NULL DEFAULT 0,
  criterion_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  feedback TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'published')),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_teacher_evaluations_updated_at
  BEFORE UPDATE ON public.teacher_evaluations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 22. EXAM RESULTS
CREATE TABLE IF NOT EXISTS public.exam_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL UNIQUE REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  listening_score NUMERIC(6,2) NOT NULL DEFAULT 0,
  listening_max NUMERIC(6,2) NOT NULL DEFAULT 0,
  reading_score NUMERIC(6,2) NOT NULL DEFAULT 0,
  reading_max NUMERIC(6,2) NOT NULL DEFAULT 0,
  writing_score NUMERIC(6,2) NOT NULL DEFAULT 0,
  writing_max NUMERIC(6,2) NOT NULL DEFAULT 0,
  total_score NUMERIC(6,2) NOT NULL DEFAULT 0,
  total_max NUMERIC(6,2) NOT NULL DEFAULT 0,
  percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  estimated_band NUMERIC(3,1),
  status TEXT NOT NULL DEFAULT 'pending_evaluation' CHECK (status IN ('pending_evaluation', 'evaluated', 'published')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exam_results_student ON public.exam_results(student_id);

-- 23. PLATFORM SETTINGS
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
