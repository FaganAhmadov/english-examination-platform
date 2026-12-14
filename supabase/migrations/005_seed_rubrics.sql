-- 005_seed_rubrics.sql
-- Default IELTS-inspired Writing evaluation rubrics and platform settings

INSERT INTO public.evaluation_rubrics (name, task_type, criteria, max_score, is_default)
VALUES
  (
    'IELTS Academic Task 1 Standard Rubric',
    'academic_task_1',
    '[
      {"key": "task_response", "label": "Task Achievement", "maxScore": 9, "description": "Overview, key features, and accurate data/process description"},
      {"key": "coherence_cohesion", "label": "Coherence and Cohesion", "maxScore": 9, "description": "Logical organization, paragraphing, and cohesive devices"},
      {"key": "lexical_resource", "label": "Lexical Resource", "maxScore": 9, "description": "Range and accuracy of vocabulary"},
      {"key": "grammatical_range", "label": "Grammatical Range and Accuracy", "maxScore": 9, "description": "Variety and accuracy of sentence structures"}
    ]'::jsonb,
    9.0,
    true
  ),
  (
    'IELTS Task 2 Essay Standard Rubric',
    'academic_task_2',
    '[
      {"key": "task_response", "label": "Task Response", "maxScore": 9, "description": "Addressing all parts of the prompt with a clear position and supported ideas"},
      {"key": "coherence_cohesion", "label": "Coherence and Cohesion", "maxScore": 9, "description": "Clear progression, effective paragraphing, and natural linking"},
      {"key": "lexical_resource", "label": "Lexical Resource", "maxScore": 9, "description": "Precision, collocation, and academic register"},
      {"key": "grammatical_range", "label": "Grammatical Range and Accuracy", "maxScore": 9, "description": "Complex structures and error-free clauses"}
    ]'::jsonb,
    9.0,
    true
  )
ON CONFLICT DO NOTHING;

INSERT INTO public.platform_settings (key, value)
VALUES
  ('ai_evaluation', '{"enabled": false, "provider": "none", "note": "Configure AI_PROVIDER and AI_API_KEY in Supabase Edge Function Secrets to enable optional AI suggestions."}'::jsonb),
  ('general', '{"institution_name": "LexisExam", "allow_student_self_registration": true, "show_unofficial_band_disclaimer": true}'::jsonb)
ON CONFLICT (key) DO NOTHING;
