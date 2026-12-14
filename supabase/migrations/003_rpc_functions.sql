-- 003_rpc_functions.sql
-- Server-authoritative examination lifecycle, snapshotting, and objective scoring

-- 1. Build immutable snapshot of an exam (WITHOUT answer keys) and publish
CREATE OR REPLACE FUNCTION public.publish_exam_version(p_exam_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_version_num INTEGER;
  v_version_id UUID;
  v_snapshot JSONB;
BEGIN
  IF NOT public.can_manage_exam(p_exam_id) THEN
    RAISE EXCEPTION 'Unauthorized to publish this examination';
  END IF;

  SELECT COALESCE(MAX(version_number), 0) + 1
  INTO v_version_num
  FROM public.exam_versions
  WHERE exam_id = p_exam_id;

  SELECT jsonb_build_object(
    'exam', (
      SELECT jsonb_build_object(
        'id', e.id,
        'title', e.title,
        'description', e.description,
        'category', e.category,
        'test_format', e.test_format,
        'exam_mode', e.exam_mode,
        'total_duration_minutes', e.total_duration_minutes,
        'listening_duration_minutes', e.listening_duration_minutes,
        'reading_duration_minutes', e.reading_duration_minutes,
        'writing_duration_minutes', e.writing_duration_minutes,
        'total_max_score', e.total_max_score,
        'passing_score', e.passing_score,
        'navigation_rules', e.navigation_rules,
        'scoring_rules', e.scoring_rules,
        'ai_evaluation_enabled', e.ai_evaluation_enabled,
        'manual_evaluation_enabled', e.manual_evaluation_enabled,
        'results_publish_mode', e.results_publish_mode
      )
      FROM public.exams e WHERE e.id = p_exam_id
    ),
    'sections', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', s.id,
          'section_type', s.section_type,
          'title', s.title,
          'instructions', s.instructions,
          'order_index', s.order_index,
          'duration_minutes', s.duration_minutes,
          'playback_rules', s.playback_rules,
          'audio_files', COALESCE((
            SELECT jsonb_agg(to_jsonb(af) ORDER BY af.order_index)
            FROM public.audio_files af WHERE af.section_id = s.id
          ), '[]'::jsonb),
          'reading_passages', COALESCE((
            SELECT jsonb_agg(to_jsonb(rp) ORDER BY rp.order_index)
            FROM public.reading_passages rp WHERE rp.section_id = s.id
          ), '[]'::jsonb),
          'question_groups', COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', qg.id,
                'passage_id', qg.passage_id,
                'audio_file_id', qg.audio_file_id,
                'title', qg.title,
                'instructions', qg.instructions,
                'question_type', qg.question_type,
                'shared_context', qg.shared_context,
                'order_index', qg.order_index,
                'questions', COALESCE((
                  SELECT jsonb_agg(
                    jsonb_build_object(
                      'id', q.id,
                      'question_number', q.question_number,
                      'question_type', q.question_type,
                      'prompt', q.prompt,
                      'metadata', q.metadata,
                      'points', q.points,
                      'requires_manual_review', q.requires_manual_review,
                      'order_index', q.order_index,
                      'options', COALESCE((
                        SELECT jsonb_agg(
                          jsonb_build_object(
                            'id', qo.id,
                            'label', qo.label,
                            'option_text', qo.option_text,
                            'order_index', qo.order_index
                          ) ORDER BY qo.order_index
                        )
                        FROM public.question_options qo WHERE qo.question_id = q.id
                      ), '[]'::jsonb)
                    ) ORDER BY q.order_index, q.question_number
                  )
                  FROM public.questions q WHERE q.group_id = qg.id
                ), '[]'::jsonb)
              ) ORDER BY qg.order_index
            )
            FROM public.question_groups qg WHERE qg.section_id = s.id
          ), '[]'::jsonb),
          'writing_tasks', COALESCE((
            SELECT jsonb_agg(to_jsonb(wt) ORDER BY wt.order_index, wt.task_number)
            FROM public.writing_tasks wt WHERE wt.section_id = s.id
          ), '[]'::jsonb)
        ) ORDER BY s.order_index
      )
      FROM public.exam_sections s WHERE s.exam_id = p_exam_id
    ), '[]'::jsonb)
  ) INTO v_snapshot;

  INSERT INTO public.exam_versions (exam_id, version_number, snapshot, is_published, created_by)
  VALUES (p_exam_id, v_version_num, v_snapshot, true, auth.uid())
  RETURNING id INTO v_version_id;

  UPDATE public.exams
  SET status = 'published',
      current_version_id = v_version_id,
      updated_at = NOW()
  WHERE id = p_exam_id;

  RETURN v_version_id;
END;
$$;

-- 2. Join group session by access code
CREATE OR REPLACE FUNCTION public.join_session_by_code(p_access_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session public.exam_sessions%ROWTYPE;
  v_exam public.exams%ROWTYPE;
  v_count INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_session
  FROM public.exam_sessions
  WHERE UPPER(TRIM(access_code)) = UPPER(TRIM(p_access_code))
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid access code. Please verify with your teacher.';
  END IF;

  IF v_session.status IN ('cancelled', 'completed') THEN
    RAISE EXCEPTION 'This examination session is no longer active.';
  END IF;

  IF NOW() > v_session.ends_at THEN
    UPDATE public.exam_sessions SET status = 'completed' WHERE id = v_session.id;
    RAISE EXCEPTION 'This examination session has already expired.';
  END IF;

  SELECT * INTO v_exam FROM public.exams WHERE id = v_session.exam_id;

  SELECT COUNT(*) INTO v_count
  FROM public.session_participants
  WHERE session_id = v_session.id AND student_id <> auth.uid();

  IF v_count >= v_session.max_capacity THEN
    RAISE EXCEPTION 'This examination session has reached maximum participant capacity.';
  END IF;

  INSERT INTO public.session_participants (session_id, student_id, status)
  VALUES (v_session.id, auth.uid(), 'joined')
  ON CONFLICT (session_id, student_id) DO NOTHING;

  RETURN jsonb_build_object(
    'session_id', v_session.id,
    'exam_id', v_session.exam_id,
    'title', v_session.title,
    'starts_at', v_session.starts_at,
    'ends_at', v_session.ends_at,
    'duration_minutes', v_session.duration_minutes,
    'status', v_session.status,
    'exam_title', v_exam.title
  );
END;
$$;

-- 3. Start or resume an exam attempt with server-authoritative deadline
CREATE OR REPLACE FUNCTION public.start_exam_attempt(
  p_exam_id UUID,
  p_session_id UUID DEFAULT NULL
)
RETURNS public.exam_attempts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_exam public.exams%ROWTYPE;
  v_session public.exam_sessions%ROWTYPE;
  v_version public.exam_versions%ROWTYPE;
  v_existing public.exam_attempts%ROWTYPE;
  v_attempt public.exam_attempts%ROWTYPE;
  v_attempt_count INTEGER;
  v_duration_minutes INTEGER;
  v_deadline TIMESTAMPTZ;
  v_first_section TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Check if student already has an active attempt for this exam/session
  SELECT * INTO v_existing
  FROM public.exam_attempts
  WHERE student_id = auth.uid()
    AND exam_id = p_exam_id
    AND (p_session_id IS NULL AND session_id IS NULL OR session_id = p_session_id)
    AND status = 'in_progress'
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    RETURN v_existing;
  END IF;

  SELECT * INTO v_exam FROM public.exams WHERE id = p_exam_id;
  IF NOT FOUND OR v_exam.status <> 'published' THEN
    RAISE EXCEPTION 'Examination is not available.';
  END IF;

  IF v_exam.available_from IS NOT NULL AND NOW() < v_exam.available_from THEN
    RAISE EXCEPTION 'This examination is not open yet.';
  END IF;

  IF v_exam.expires_at IS NOT NULL AND NOW() > v_exam.expires_at THEN
    RAISE EXCEPTION 'This examination has expired.';
  END IF;

  -- Enforce max attempts if configured
  IF v_exam.max_attempts > 0 THEN
    SELECT COUNT(*) INTO v_attempt_count
    FROM public.exam_attempts
    WHERE student_id = auth.uid() AND exam_id = p_exam_id;

    IF v_attempt_count >= v_exam.max_attempts THEN
      RAISE EXCEPTION 'You have reached the maximum allowed attempts (%) for this examination.', v_exam.max_attempts;
    END IF;
  END IF;

  v_duration_minutes := v_exam.total_duration_minutes;

  IF p_session_id IS NOT NULL THEN
    SELECT * INTO v_session FROM public.exam_sessions WHERE id = p_session_id;
    IF NOT FOUND OR v_session.status IN ('cancelled', 'completed') THEN
      RAISE EXCEPTION 'Examination session is unavailable.';
    END IF;
    IF NOW() < v_session.starts_at THEN
      RAISE EXCEPTION 'Scheduled session has not started yet.';
    END IF;
    IF NOW() > v_session.ends_at THEN
      RAISE EXCEPTION 'Scheduled session has ended.';
    END IF;
    v_duration_minutes := v_session.duration_minutes;
    v_deadline := LEAST(NOW() + (v_duration_minutes || ' minutes')::INTERVAL, v_session.ends_at);

    UPDATE public.session_participants
    SET status = 'in_progress'
    WHERE session_id = p_session_id AND student_id = auth.uid();
  ELSE
    v_deadline := NOW() + (v_duration_minutes || ' minutes')::INTERVAL;
  END IF;

  -- Load snapshotted version
  SELECT * INTO v_version
  FROM public.exam_versions
  WHERE id = COALESCE(v_session.exam_version_id, v_exam.current_version_id);

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Published examination snapshot not found.';
  END IF;

  v_first_section := COALESCE(v_version.snapshot->'sections'->0->>'section_type', 'listening');

  INSERT INTO public.exam_attempts (
    exam_id,
    exam_version_id,
    session_id,
    student_id,
    mode,
    status,
    started_at,
    server_deadline,
    current_section,
    version_snapshot
  ) VALUES (
    p_exam_id,
    v_version.id,
    p_session_id,
    auth.uid(),
    CASE WHEN p_session_id IS NOT NULL THEN 'group' ELSE 'individual' END,
    'in_progress',
    NOW(),
    v_deadline,
    v_first_section,
    v_version.snapshot
  )
  RETURNING * INTO v_attempt;

  RETURN v_attempt;
END;
$$;

-- 4. Save student answer with server deadline check
CREATE OR REPLACE FUNCTION public.save_student_answer(
  p_attempt_id UUID,
  p_question_id UUID,
  p_answer_value JSONB,
  p_is_flagged BOOLEAN DEFAULT false
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempt public.exam_attempts%ROWTYPE;
BEGIN
  SELECT * INTO v_attempt FROM public.exam_attempts WHERE id = p_attempt_id;
  IF NOT FOUND OR v_attempt.student_id <> auth.uid() THEN
    RAISE EXCEPTION 'Attempt not found';
  END IF;
  IF v_attempt.status <> 'in_progress' THEN
    RAISE EXCEPTION 'Attempt is already closed';
  END IF;
  IF NOW() > v_attempt.server_deadline + INTERVAL '20 seconds' THEN
    RAISE EXCEPTION 'Examination deadline has passed';
  END IF;

  INSERT INTO public.student_answers (attempt_id, question_id, answer_value, is_flagged, updated_at)
  VALUES (p_attempt_id, p_question_id, p_answer_value, p_is_flagged, NOW())
  ON CONFLICT (attempt_id, question_id)
  DO UPDATE SET
    answer_value = EXCLUDED.answer_value,
    is_flagged = EXCLUDED.is_flagged,
    updated_at = NOW();
END;
$$;

-- 5. Save writing submission with server deadline check
CREATE OR REPLACE FUNCTION public.save_writing_submission(
  p_attempt_id UUID,
  p_task_id UUID,
  p_response_text TEXT,
  p_word_count INTEGER
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempt public.exam_attempts%ROWTYPE;
  v_id UUID;
BEGIN
  SELECT * INTO v_attempt FROM public.exam_attempts WHERE id = p_attempt_id;
  IF NOT FOUND OR v_attempt.student_id <> auth.uid() THEN
    RAISE EXCEPTION 'Attempt not found';
  END IF;
  IF v_attempt.status <> 'in_progress' THEN
    RAISE EXCEPTION 'Attempt is already closed';
  END IF;
  IF NOW() > v_attempt.server_deadline + INTERVAL '20 seconds' THEN
    RAISE EXCEPTION 'Examination deadline has passed';
  END IF;

  INSERT INTO public.writing_submissions (attempt_id, task_id, response_text, word_count, updated_at)
  VALUES (p_attempt_id, p_task_id, COALESCE(p_response_text, ''), COALESCE(p_word_count, 0), NOW())
  ON CONFLICT (attempt_id, task_id)
  DO UPDATE SET
    response_text = EXCLUDED.response_text,
    word_count = EXCLUDED.word_count,
    updated_at = NOW()
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- 6. Helper to normalize objective answer text
CREATE OR REPLACE FUNCTION public.normalize_exam_answer(
  p_val TEXT,
  p_case_sensitive BOOLEAN,
  p_norm_ws BOOLEAN
)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_out TEXT;
BEGIN
  v_out := COALESCE(p_val, '');
  IF p_norm_ws THEN
    v_out := REGEXP_REPLACE(TRIM(v_out), '\s+', ' ', 'g');
  ELSE
    v_out := TRIM(v_out);
  END IF;
  IF NOT p_case_sensitive THEN
    v_out := LOWER(v_out);
  END IF;
  RETURN v_out;
END;
$$;

-- 7. Submit attempt & auto-grade Listening and objective Reading questions
CREATE OR REPLACE FUNCTION public.submit_exam_attempt(
  p_attempt_id UUID,
  p_is_auto BOOLEAN DEFAULT false
)
RETURNS public.exam_results
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempt public.exam_attempts%ROWTYPE;
  v_exam public.exams%ROWTYPE;
  v_result public.exam_results%ROWTYPE;
  v_q RECORD;
  v_ans public.student_answers%ROWTYPE;
  v_key public.question_answer_keys%ROWTYPE;
  v_student_text TEXT;
  v_is_correct BOOLEAN;
  v_listening_score NUMERIC(6,2) := 0;
  v_listening_max NUMERIC(6,2) := 0;
  v_reading_score NUMERIC(6,2) := 0;
  v_reading_max NUMERIC(6,2) := 0;
  v_writing_max NUMERIC(6,2) := 0;
  v_has_writing BOOLEAN := false;
  v_needs_manual BOOLEAN := false;
  v_total_score NUMERIC(6,2) := 0;
  v_total_max NUMERIC(6,2) := 0;
  v_pct NUMERIC(5,2) := 0;
  v_band NUMERIC(3,1) := NULL;
  v_attempt_status TEXT;
  v_result_status TEXT;
BEGIN
  SELECT * INTO v_attempt FROM public.exam_attempts WHERE id = p_attempt_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Attempt not found';
  END IF;
  IF v_attempt.student_id <> auth.uid() AND NOT public.can_manage_exam(v_attempt.exam_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Idempotent: if already submitted, return existing result
  IF v_attempt.status <> 'in_progress' THEN
    SELECT * INTO v_result FROM public.exam_results WHERE attempt_id = p_attempt_id;
    RETURN v_result;
  END IF;

  SELECT * INTO v_exam FROM public.exams WHERE id = v_attempt.exam_id;

  -- Score all Listening and Reading questions in this exam
  FOR v_q IN
    SELECT q.id, q.points, q.requires_manual_review, s.section_type
    FROM public.questions q
    JOIN public.exam_sections s ON s.id = q.section_id
    WHERE q.exam_id = v_attempt.exam_id
  LOOP
    IF v_q.section_type = 'listening' THEN
      v_listening_max := v_listening_max + v_q.points;
    ELSIF v_q.section_type = 'reading' THEN
      v_reading_max := v_reading_max + v_q.points;
    END IF;

    SELECT * INTO v_ans
    FROM public.student_answers
    WHERE attempt_id = p_attempt_id AND question_id = v_q.id;

    SELECT * INTO v_key
    FROM public.question_answer_keys
    WHERE question_id = v_q.id;

    IF v_q.requires_manual_review OR NOT FOUND OR jsonb_array_length(v_key.accepted_answers) = 0 THEN
      v_needs_manual := true;
      IF v_ans.id IS NOT NULL THEN
        UPDATE public.student_answers
        SET needs_manual_review = true, is_correct = NULL, score_awarded = 0
        WHERE id = v_ans.id;
      END IF;
    ELSE
      v_student_text := COALESCE(v_ans.answer_value #>> '{}', '');
      v_is_correct := EXISTS (
        SELECT 1
        FROM jsonb_array_elements_text(v_key.accepted_answers) AS acc(val)
        WHERE public.normalize_exam_answer(v_student_text, v_key.case_sensitive, v_key.normalize_whitespace)
            = public.normalize_exam_answer(acc.val, v_key.case_sensitive, v_key.normalize_whitespace)
          AND public.normalize_exam_answer(v_student_text, v_key.case_sensitive, v_key.normalize_whitespace) <> ''
      );

      IF v_ans.id IS NOT NULL THEN
        UPDATE public.student_answers
        SET is_correct = v_is_correct,
            score_awarded = CASE WHEN v_is_correct THEN v_q.points ELSE 0 END,
            needs_manual_review = false
        WHERE id = v_ans.id;
      END IF;

      IF v_is_correct THEN
        IF v_q.section_type = 'listening' THEN
          v_listening_score := v_listening_score + v_q.points;
        ELSIF v_q.section_type = 'reading' THEN
          v_reading_score := v_reading_score + v_q.points;
        END IF;
      END IF;
    END IF;
  END LOOP;

  -- Check writing tasks
  SELECT COALESCE(SUM(max_score), 0), COUNT(*) > 0
  INTO v_writing_max, v_has_writing
  FROM public.writing_tasks
  WHERE exam_id = v_attempt.exam_id;

  IF v_has_writing THEN
    UPDATE public.writing_submissions
    SET submitted_at = NOW()
    WHERE attempt_id = p_attempt_id AND submitted_at IS NULL;
  END IF;

  v_total_score := v_listening_score + v_reading_score;
  v_total_max := v_listening_max + v_reading_max + v_writing_max;
  IF v_total_max > 0 THEN
    v_pct := ROUND((v_total_score / v_total_max) * 100, 2);
    -- Unofficial band estimate (0 - 9.0 in 0.5 increments)
    v_band := LEAST(9.0, GREATEST(2.5, ROUND((v_pct / 100.0 * 9.0) * 2) / 2.0));
  END IF;

  IF v_has_writing OR v_needs_manual OR v_exam.results_publish_mode <> 'immediate' THEN
    v_attempt_status := CASE WHEN p_is_auto AND NOW() > v_attempt.server_deadline THEN 'expired' ELSE 'under_evaluation' END;
    v_result_status := 'pending_evaluation';
  ELSE
    v_attempt_status := 'published';
    v_result_status := 'published';
  END IF;

  UPDATE public.exam_attempts
  SET status = v_attempt_status,
      submitted_at = NOW(),
      time_spent_seconds = GREATEST(0, EXTRACT(EPOCH FROM (NOW() - started_at))::INTEGER)
  WHERE id = p_attempt_id;

  IF v_attempt.session_id IS NOT NULL THEN
    UPDATE public.session_participants
    SET status = CASE WHEN p_is_auto AND NOW() > v_attempt.server_deadline THEN 'expired' ELSE 'submitted' END
    WHERE session_id = v_attempt.session_id AND student_id = v_attempt.student_id;
  END IF;

  INSERT INTO public.exam_results (
    attempt_id, student_id, exam_id,
    listening_score, listening_max,
    reading_score, reading_max,
    writing_score, writing_max,
    total_score, total_max,
    percentage, estimated_band,
    status,
    published_at
  ) VALUES (
    p_attempt_id, v_attempt.student_id, v_attempt.exam_id,
    v_listening_score, v_listening_max,
    v_reading_score, v_reading_max,
    0, v_writing_max,
    v_total_score, v_total_max,
    v_pct, v_band,
    v_result_status,
    CASE WHEN v_result_status = 'published' THEN NOW() ELSE NULL END
  )
  RETURNING * INTO v_result;

  RETURN v_result;
END;
$$;

-- 8. Approve & publish writing evaluation + recompute final result
CREATE OR REPLACE FUNCTION public.finalize_attempt_evaluation(p_attempt_id UUID)
RETURNS public.exam_results
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempt public.exam_attempts%ROWTYPE;
  v_writing_score NUMERIC(6,2) := 0;
  v_result public.exam_results%ROWTYPE;
  v_total NUMERIC(6,2);
  v_pct NUMERIC(5,2);
  v_band NUMERIC(3,1);
BEGIN
  SELECT * INTO v_attempt FROM public.exam_attempts WHERE id = p_attempt_id;
  IF NOT FOUND OR NOT public.can_manage_exam(v_attempt.exam_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT COALESCE(SUM(final_score), 0)
  INTO v_writing_score
  FROM public.teacher_evaluations
  WHERE attempt_id = p_attempt_id AND status IN ('approved', 'published');

  UPDATE public.teacher_evaluations
  SET status = 'published', approved_at = COALESCE(approved_at, NOW())
  WHERE attempt_id = p_attempt_id;

  SELECT * INTO v_result FROM public.exam_results WHERE attempt_id = p_attempt_id;
  v_total := v_result.listening_score + v_result.reading_score + v_writing_score;
  v_pct := CASE WHEN v_result.total_max > 0 THEN ROUND((v_total / v_result.total_max) * 100, 2) ELSE 0 END;
  v_band := CASE WHEN v_result.total_max > 0 THEN LEAST(9.0, GREATEST(2.5, ROUND((v_pct / 100.0 * 9.0) * 2) / 2.0)) ELSE NULL END;

  UPDATE public.exam_results
  SET writing_score = v_writing_score,
      total_score = v_total,
      percentage = v_pct,
      estimated_band = v_band,
      status = 'published',
      published_at = NOW(),
      updated_at = NOW()
  WHERE attempt_id = p_attempt_id
  RETURNING * INTO v_result;

  UPDATE public.exam_attempts
  SET status = 'published', updated_at = NOW()
  WHERE id = p_attempt_id;

  RETURN v_result;
END;
$$;
