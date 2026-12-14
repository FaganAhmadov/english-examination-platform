/**
 * Normalizes a student's text answer for objective comparison.
 */
export function normalizeAnswer(value, { caseSensitive = false, normalizeWhitespace = true } = {}) {
  if (value == null) return '';
  let str = String(value);
  if (normalizeWhitespace) {
    str = str.trim().replace(/\s+/g, ' ');
  } else {
    str = str.trim();
  }
  if (!caseSensitive) {
    str = str.toLowerCase();
  }
  return str;
}

/**
 * Evaluates a single student answer against an answer key object (used in unit tests and teacher preview).
 * In production student submissions, authoritative grading happens inside Supabase PostgreSQL RPCs.
 */
export function evaluateObjectiveAnswer(studentAnswer, answerKey) {
  if (!answerKey || !Array.isArray(answerKey.accepted_answers) || answerKey.accepted_answers.length === 0) {
    return { isCorrect: false, needsManualReview: true };
  }

  const options = {
    caseSensitive: Boolean(answerKey.case_sensitive),
    normalizeWhitespace: answerKey.normalize_whitespace !== false,
  };

  const normalizedStudent = normalizeAnswer(studentAnswer, options);
  if (!normalizedStudent) {
    return { isCorrect: false, needsManualReview: false };
  }

  const isCorrect = answerKey.accepted_answers.some(
    (accepted) => normalizeAnswer(accepted, options) === normalizedStudent
  );

  return { isCorrect, needsManualReview: false };
}
