-- 002_rls_policies.sql
-- Strict Row Level Security policies for LexisExam

-- Helper functions to check user role safely
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT COALESCE(public.current_user_role() = 'admin', false);
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_teacher_or_admin()
RETURNS BOOLEAN AS $$
  SELECT COALESCE(public.current_user_role() IN ('teacher', 'admin'), false);
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.can_manage_exam(p_exam_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.exams e
    WHERE e.id = p_exam_id
      AND (
        public.is_admin()
        OR e.created_by = auth.uid()
        OR EXISTS (
          SELECT 1 FROM public.teacher_assignments ta
          WHERE ta.exam_id = p_exam_id AND ta.teacher_id = auth.uid()
        )
      )
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluation_rubrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audio_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_passages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_answer_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.writing_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.writing_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "profiles_select_own_or_staff" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_teacher_or_admin());

CREATE POLICY "profiles_update_own_safe" ON public.profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  );

CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- EVALUATION RUBRICS
CREATE POLICY "rubrics_select_authenticated" ON public.evaluation_rubrics
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "rubrics_manage_staff" ON public.evaluation_rubrics
  FOR ALL USING (public.is_teacher_or_admin()) WITH CHECK (public.is_teacher_or_admin());

-- EXAMS
CREATE POLICY "exams_select_published_or_manager" ON public.exams
  FOR SELECT USING (status = 'published' OR public.can_manage_exam(id));

CREATE POLICY "exams_insert_staff" ON public.exams
  FOR INSERT WITH CHECK (public.is_teacher_or_admin() AND created_by = auth.uid());

CREATE POLICY "exams_update_manager" ON public.exams
  FOR UPDATE USING (public.can_manage_exam(id)) WITH CHECK (public.can_manage_exam(id));

CREATE POLICY "exams_delete_manager" ON public.exams
  FOR DELETE USING (public.can_manage_exam(id));

-- EXAM VERSIONS
CREATE POLICY "exam_versions_select_published_or_manager" ON public.exam_versions
  FOR SELECT USING (is_published = true OR public.can_manage_exam(exam_id));

CREATE POLICY "exam_versions_insert_manager" ON public.exam_versions
  FOR INSERT WITH CHECK (public.can_manage_exam(exam_id));

-- TEACHER ASSIGNMENTS
CREATE POLICY "teacher_assignments_select" ON public.teacher_assignments
  FOR SELECT USING (teacher_id = auth.uid() OR public.is_admin());

CREATE POLICY "teacher_assignments_admin" ON public.teacher_assignments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- EXAM CONTENT TABLES (sections, audio, passages, groups, questions, options, writing_tasks, media)
-- Students can read published exam content (answer keys are in a separate table).
CREATE POLICY "exam_sections_select" ON public.exam_sections
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_id AND e.status = 'published')
    OR public.can_manage_exam(exam_id)
  );
CREATE POLICY "exam_sections_manage" ON public.exam_sections
  FOR ALL USING (public.can_manage_exam(exam_id)) WITH CHECK (public.can_manage_exam(exam_id));

CREATE POLICY "audio_files_select" ON public.audio_files
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_id AND e.status = 'published')
    OR public.can_manage_exam(exam_id)
  );
CREATE POLICY "audio_files_manage" ON public.audio_files
  FOR ALL USING (public.can_manage_exam(exam_id)) WITH CHECK (public.can_manage_exam(exam_id));

CREATE POLICY "reading_passages_select" ON public.reading_passages
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_id AND e.status = 'published')
    OR public.can_manage_exam(exam_id)
  );
CREATE POLICY "reading_passages_manage" ON public.reading_passages
  FOR ALL USING (public.can_manage_exam(exam_id)) WITH CHECK (public.can_manage_exam(exam_id));

CREATE POLICY "question_groups_select" ON public.question_groups
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_id AND e.status = 'published')
    OR public.can_manage_exam(exam_id)
  );
CREATE POLICY "question_groups_manage" ON public.question_groups
  FOR ALL USING (public.can_manage_exam(exam_id)) WITH CHECK (public.can_manage_exam(exam_id));

CREATE POLICY "questions_select" ON public.questions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_id AND e.status = 'published')
    OR public.can_manage_exam(exam_id)
  );
CREATE POLICY "questions_manage" ON public.questions
  FOR ALL USING (public.can_manage_exam(exam_id)) WITH CHECK (public.can_manage_exam(exam_id));

CREATE POLICY "question_options_select" ON public.question_options
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.questions q
      JOIN public.exams e ON e.id = q.exam_id
      WHERE q.id = question_id AND (e.status = 'published' OR public.can_manage_exam(e.id))
    )
  );
CREATE POLICY "question_options_manage" ON public.question_options
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.questions q WHERE q.id = question_id AND public.can_manage_exam(q.exam_id))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.questions q WHERE q.id = question_id AND public.can_manage_exam(q.exam_id))
  );

-- QUESTION ANSWER KEYS: ONLY MANAGERS (TEACHER OWNER / ASSIGNED / ADMIN). STUDENTS NEVER!
CREATE POLICY "answer_keys_manager_only" ON public.question_answer_keys
  FOR ALL USING (public.can_manage_exam(exam_id)) WITH CHECK (public.can_manage_exam(exam_id));

CREATE POLICY "writing_tasks_select" ON public.writing_tasks
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_id AND e.status = 'published')
    OR public.can_manage_exam(exam_id)
  );
CREATE POLICY "writing_tasks_manage" ON public.writing_tasks
  FOR ALL USING (public.can_manage_exam(exam_id)) WITH CHECK (public.can_manage_exam(exam_id));

CREATE POLICY "exam_media_select" ON public.exam_media
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_id AND e.status = 'published')
    OR public.can_manage_exam(exam_id)
  );
CREATE POLICY "exam_media_manage" ON public.exam_media
  FOR ALL USING (public.can_manage_exam(exam_id)) WITH CHECK (public.can_manage_exam(exam_id));

-- EXAM SESSIONS & PARTICIPANTS
CREATE POLICY "exam_sessions_select" ON public.exam_sessions
  FOR SELECT USING (
    public.can_manage_exam(exam_id)
    OR EXISTS (
      SELECT 1 FROM public.session_participants sp
      WHERE sp.session_id = id AND sp.student_id = auth.uid()
    )
  );
CREATE POLICY "exam_sessions_manage" ON public.exam_sessions
  FOR ALL USING (public.can_manage_exam(exam_id)) WITH CHECK (public.can_manage_exam(exam_id));

CREATE POLICY "session_participants_select" ON public.session_participants
  FOR SELECT USING (
    student_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.exam_sessions s
      WHERE s.id = session_id AND public.can_manage_exam(s.exam_id)
    )
  );

-- EXAM ATTEMPTS
CREATE POLICY "exam_attempts_select" ON public.exam_attempts
  FOR SELECT USING (student_id = auth.uid() OR public.can_manage_exam(exam_id));

-- STUDENT ANSWERS
CREATE POLICY "student_answers_select" ON public.student_answers
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.exam_attempts a
      WHERE a.id = attempt_id AND (a.student_id = auth.uid() OR public.can_manage_exam(a.exam_id))
    )
  );

CREATE POLICY "student_answers_upsert_own" ON public.student_answers
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.exam_attempts a
      WHERE a.id = attempt_id AND a.student_id = auth.uid() AND a.status = 'in_progress'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.exam_attempts a
      WHERE a.id = attempt_id AND a.student_id = auth.uid() AND a.status = 'in_progress'
    )
  );

-- WRITING SUBMISSIONS
CREATE POLICY "writing_submissions_select" ON public.writing_submissions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.exam_attempts a
      WHERE a.id = attempt_id AND (a.student_id = auth.uid() OR public.can_manage_exam(a.exam_id))
    )
  );

CREATE POLICY "writing_submissions_upsert_own" ON public.writing_submissions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.exam_attempts a
      WHERE a.id = attempt_id AND a.student_id = auth.uid() AND a.status = 'in_progress'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.exam_attempts a
      WHERE a.id = attempt_id AND a.student_id = auth.uid() AND a.status = 'in_progress'
    )
  );

-- AI EVALUATIONS
CREATE POLICY "ai_evaluations_select" ON public.ai_evaluations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.exam_attempts a
      WHERE a.id = attempt_id
        AND (
          public.can_manage_exam(a.exam_id)
          OR (a.student_id = auth.uid() AND a.status = 'published')
        )
    )
  );

CREATE POLICY "ai_evaluations_manage" ON public.ai_evaluations
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.exam_attempts a WHERE a.id = attempt_id AND public.can_manage_exam(a.exam_id))
  );

-- TEACHER EVALUATIONS
CREATE POLICY "teacher_evaluations_select" ON public.teacher_evaluations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.exam_attempts a
      WHERE a.id = attempt_id
        AND (
          public.can_manage_exam(a.exam_id)
          OR (a.student_id = auth.uid() AND status = 'published')
        )
    )
  );

CREATE POLICY "teacher_evaluations_manage" ON public.teacher_evaluations
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.exam_attempts a WHERE a.id = attempt_id AND public.can_manage_exam(a.exam_id))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.exam_attempts a WHERE a.id = attempt_id AND public.can_manage_exam(a.exam_id))
  );

-- EXAM RESULTS
CREATE POLICY "exam_results_select" ON public.exam_results
  FOR SELECT USING (
    (student_id = auth.uid() AND status = 'published')
    OR public.can_manage_exam(exam_id)
  );

CREATE POLICY "exam_results_manage" ON public.exam_results
  FOR ALL USING (public.can_manage_exam(exam_id)) WITH CHECK (public.can_manage_exam(exam_id));

-- PLATFORM SETTINGS
CREATE POLICY "platform_settings_select" ON public.platform_settings
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "platform_settings_admin" ON public.platform_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
