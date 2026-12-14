export const ROLES = {
  ADMIN: 'admin',
  TEACHER: 'teacher',
  STUDENT: 'student',
};

export const EXAM_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
};

export const TEST_FORMATS = {
  ACADEMIC: 'academic',
  GENERAL_TRAINING: 'general_training',
};

export const EXAM_MODES = {
  FULL_MOCK: 'full_mock',
  LISTENING: 'listening',
  READING: 'reading',
  WRITING: 'writing',
};

export const SECTION_TYPES = {
  LISTENING: 'listening',
  READING: 'reading',
  WRITING: 'writing',
};

export const ATTEMPT_STATUS = {
  NOT_STARTED: 'not_started',
  IN_PROGRESS: 'in_progress',
  SUBMITTED: 'submitted',
  EXPIRED: 'expired',
  UNDER_EVALUATION: 'under_evaluation',
  EVALUATED: 'evaluated',
  PUBLISHED: 'published',
};

export const AUTOSAVE_STATUS = {
  IDLE: 'idle',
  SAVING: 'saving',
  SAVED: 'saved',
  OFFLINE: 'connection_lost',
  RECONNECTING: 'reconnecting',
  FAILED: 'save_failed',
};

export const LISTENING_QUESTION_TYPES = [
  { value: 'multiple_choice', label: 'Multiple Choice', objective: true },
  { value: 'matching', label: 'Matching', objective: true },
  { value: 'form_completion', label: 'Form Completion', objective: true },
  { value: 'note_completion', label: 'Note Completion', objective: true },
  { value: 'table_completion', label: 'Table Completion', objective: true },
  { value: 'flow_chart_completion', label: 'Flow-chart Completion', objective: true },
  { value: 'sentence_completion', label: 'Sentence Completion', objective: true },
  { value: 'short_answer', label: 'Short-answer Question', objective: true },
  { value: 'map_labelling', label: 'Map Labelling', objective: true },
  { value: 'diagram_labelling', label: 'Diagram Labelling', objective: true },
];

export const READING_QUESTION_TYPES = [
  { value: 'multiple_choice', label: 'Multiple Choice', objective: true },
  { value: 'true_false_not_given', label: 'True / False / Not Given', objective: true },
  { value: 'yes_no_not_given', label: 'Yes / No / Not Given', objective: true },
  { value: 'matching_headings', label: 'Matching Headings', objective: true },
  { value: 'matching_information', label: 'Matching Information', objective: true },
  { value: 'matching_features', label: 'Matching Features', objective: true },
  { value: 'matching_sentence_endings', label: 'Matching Sentence Endings', objective: true },
  { value: 'sentence_completion', label: 'Sentence Completion', objective: true },
  { value: 'summary_completion', label: 'Summary Completion', objective: true },
  { value: 'note_completion', label: 'Note Completion', objective: true },
  { value: 'table_completion', label: 'Table Completion', objective: true },
  { value: 'flow_chart_completion', label: 'Flow-chart Completion', objective: true },
  { value: 'short_answer', label: 'Short-answer Question', objective: true },
];

export const WRITING_TASK_TYPES = [
  { value: 'academic_task_1', label: 'Academic Writing Task 1 (Report / Visual)' },
  { value: 'academic_task_2', label: 'Academic Writing Task 2 (Essay)' },
  { value: 'general_task_1', label: 'General Training Writing Task 1 (Letter)' },
  { value: 'general_task_2', label: 'General Training Writing Task 2 (Essay)' },
];

export const DEFAULT_WRITING_CRITERIA = [
  { key: 'task_response', label: 'Task Achievement / Response', maxScore: 9 },
  { key: 'coherence_cohesion', label: 'Coherence and Cohesion', maxScore: 9 },
  { key: 'lexical_resource', label: 'Lexical Resource', maxScore: 9 },
  { key: 'grammatical_range', label: 'Grammatical Range and Accuracy', maxScore: 9 },
];

/**
 * Converts a percentage or raw 40-item IELTS score to an unofficial estimated IELTS band (0.0 - 9.0 in 0.5 steps).
 * Clearly labeled in UI as an unofficial estimate.
 */
export function estimateIeltsBand(score, maxScore) {
  if (!maxScore || maxScore <= 0 || score == null) return null;
  const pct = (Number(score) / Number(maxScore)) * 100;
  if (pct >= 97.5) return 9.0;
  if (pct >= 92.5) return 8.5;
  if (pct >= 87.5) return 8.0;
  if (pct >= 80) return 7.5;
  if (pct >= 72.5) return 7.0;
  if (pct >= 65) return 6.5;
  if (pct >= 57.5) return 6.0;
  if (pct >= 47.5) return 5.5;
  if (pct >= 37.5) return 5.0;
  if (pct >= 30) return 4.5;
  if (pct >= 22.5) return 4.0;
  if (pct >= 15) return 3.5;
  if (pct >= 10) return 3.0;
  return 2.5;
}
