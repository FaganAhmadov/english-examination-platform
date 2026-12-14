import { useEffect, useState } from 'react';
import { ClipboardCheck, Sparkles, CheckCircle2, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DEFAULT_WRITING_CRITERIA } from '../../config/constants';
import {
  fetchPendingWritingEvaluations,
  finalizeAttemptEvaluation,
  requestAiWritingEvaluation,
  saveTeacherEvaluation,
} from '../../services/evaluation/evaluationService';
import { Card, Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Textarea } from '../../components/common/FormFields';
import { EmptyState, LoadingSpinner } from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/formatters';

export function WritingEvaluationPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [submissions, setSubmissions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [criterionScores, setCriterionScores] = useState({});
  const [finalScore, setFinalScore] = useState(6.0);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [runningAi, setRunningAi] = useState(false);

  const load = async () => {
    try {
      const list = await fetchPendingWritingEvaluations();
      setSubmissions(list);
      if (selected) {
        const updated = list.find((s) => s.id === selected.id);
        if (updated) selectSubmission(updated);
      }
    } catch (err) {
      toast.error('Failed to load writing queue', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selectSubmission = (sub) => {
    setSelected(sub);
    const existingTeacher = Array.isArray(sub.teacher_evaluations)
      ? sub.teacher_evaluations[0]
      : sub.teacher_evaluations;
    const existingAi = Array.isArray(sub.ai_evaluations)
      ? sub.ai_evaluations[0]
      : sub.ai_evaluations;

    if (existingTeacher) {
      setCriterionScores(existingTeacher.criterion_scores || {});
      setFinalScore(existingTeacher.final_score ?? 6.0);
      setFeedback(existingTeacher.feedback || '');
    } else if (existingAi) {
      setCriterionScores(existingAi.criterion_scores || {});
      setFinalScore(existingAi.suggested_score ?? 6.0);
      setFeedback(
        [existingAi.grammar_feedback, existingAi.vocabulary_feedback].filter(Boolean).join('\n\n')
      );
    } else {
      const defaults = {};
      DEFAULT_WRITING_CRITERIA.forEach((c) => {
        defaults[c.key] = 6.0;
      });
      setCriterionScores(defaults);
      setFinalScore(6.0);
      setFeedback('');
    }
  };

  const handleCriterionChange = (key, value) => {
    const updated = { ...criterionScores, [key]: Number(value) };
    setCriterionScores(updated);
    const vals = Object.values(updated).filter((v) => !Number.isNaN(v));
    if (vals.length > 0) {
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      setFinalScore(Math.round(avg * 2) / 2);
    }
  };

  const handleRunAi = async () => {
    if (!selected) return;
    setRunningAi(true);
    try {
      const res = await requestAiWritingEvaluation({
        submissionId: selected.id,
        attemptId: selected.attempt_id,
      });
      if (res?.configured === false) {
        toast.info('AI provider not configured', 'Continue with manual teacher grading.');
      } else {
        toast.success('AI draft generated', 'Review and adjust scores before approving.');
        await load();
      }
    } catch (err) {
      toast.info('AI evaluation unavailable', err.message || 'Use manual grading.');
    } finally {
      setRunningAi(false);
    }
  };

  const handleSave = async (publishNow = false) => {
    if (!selected) return;
    setSaving(true);
    try {
      await saveTeacherEvaluation({
        submissionId: selected.id,
        attemptId: selected.attempt_id,
        evaluatorId: user.id,
        finalScore: Number(finalScore),
        criterionScores,
        feedback,
        status: publishNow ? 'approved' : 'draft',
      });
      if (publishNow) {
        await finalizeAttemptEvaluation(selected.attempt_id);
        toast.success('Evaluation approved & published', 'Student can now view their final result.');
      } else {
        toast.success('Evaluation draft saved');
      }
      await load();
    } catch (err) {
      toast.error('Failed to save evaluation', err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading Writing evaluation queue..." />;

  const aiEval = selected
    ? Array.isArray(selected.ai_evaluations)
      ? selected.ai_evaluations[0]
      : selected.ai_evaluations
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Writing Evaluation Workspace</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review student Writing submissions, inspect optional AI suggestions, and approve final scores.
        </p>
      </div>

      {submissions.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No writing submissions yet"
          description="Submitted student writing tasks will appear here for evaluation."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Submission Queue */}
          <div className="space-y-2.5 lg:col-span-4">
            {submissions.map((sub) => {
              const tEval = Array.isArray(sub.teacher_evaluations)
                ? sub.teacher_evaluations[0]
                : sub.teacher_evaluations;
              const isSelected = selected?.id === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => selectSubmission(sub)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-brand-500 bg-brand-50/50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-navy-900">
                      {sub.exam_attempts?.profiles?.full_name || 'Student'}
                    </span>
                    <Badge tone={tEval?.status === 'published' ? 'green' : 'amber'}>
                      {tEval?.status || 'pending'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {sub.exam_attempts?.exams?.title} &middot; Task {sub.writing_tasks?.task_number}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {sub.word_count} words &middot; {formatDateTime(sub.submitted_at)}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Grading Workspace */}
          <div className="lg:col-span-8">
            {!selected ? (
              <Card>
                <p className="py-10 text-center text-sm text-slate-500">
                  Select a student submission on the left to begin grading.
                </p>
              </Card>
            ) : (
              <Card className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-navy-900">
                      {selected.writing_tasks?.title}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Student: {selected.exam_attempts?.profiles?.full_name} (
                      {selected.word_count} words)
                    </p>
                  </div>
                  <Button size="xs" variant="secondary" loading={runningAi} onClick={handleRunAi}>
                    <Sparkles className="h-3.5 w-3.5 text-brand-600" />
                    Generate AI Draft
                  </Button>
                </div>

                {/* Task Prompt */}
                <div className="rounded-lg bg-slate-50 p-3.5 text-xs text-slate-700">
                  <strong className="block text-navy-900">Task Prompt:</strong>
                  <p className="mt-1 whitespace-pre-wrap">{selected.writing_tasks?.prompt}</p>
                </div>

                {/* Student Response */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Student Response
                  </h3>
                  <div className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
                    {selected.response_text || '(Empty submission)'}
                  </div>
                </div>

                {/* AI Suggestion Panel */}
                {aiEval && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-xs">
                    <div className="flex items-center justify-between font-semibold text-navy-900">
                      <span>AI Suggested Evaluation (Draft Only)</span>
                      <Badge tone="blue">Suggested: {aiEval.suggested_score}</Badge>
                    </div>
                    {aiEval.grammar_feedback && (
                      <p className="mt-2 text-slate-700">
                        <strong>Grammar:</strong> {aiEval.grammar_feedback}
                      </p>
                    )}
                    {aiEval.vocabulary_feedback && (
                      <p className="mt-1 text-slate-700">
                        <strong>Vocabulary:</strong> {aiEval.vocabulary_feedback}
                      </p>
                    )}
                  </div>
                )}

                {/* Rubric Criterion Scores */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {DEFAULT_WRITING_CRITERIA.map((c) => (
                    <div key={c.key} className="rounded-lg border border-slate-200 p-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-navy-900">{c.label}</label>
                        <span className="font-mono text-sm font-bold text-brand-600">
                          {criterionScores[c.key] ?? 6.0}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={c.maxScore}
                        step={0.5}
                        value={criterionScores[c.key] ?? 6.0}
                        onChange={(e) => handleCriterionChange(c.key, e.target.value)}
                        className="mt-2 w-full accent-brand-600"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between rounded-xl bg-navy-900 px-4 py-3 text-white">
                  <span className="text-sm font-semibold">Teacher Approved Score</span>
                  <input
                    type="number"
                    min={0}
                    max={9}
                    step={0.5}
                    value={finalScore}
                    onChange={(e) => setFinalScore(e.target.value)}
                    className="w-24 rounded-lg bg-navy-800 px-3 py-1 text-right font-mono text-lg font-bold text-white"
                  />
                </div>

                <Textarea
                  label="Teacher Feedback for Student"
                  rows={4}
                  placeholder="Provide constructive feedback on task response, coherence, vocabulary, and grammar..."
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                />

                <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
                  <Button variant="secondary" loading={saving} onClick={() => handleSave(false)}>
                    <Save className="h-4 w-4" />
                    Save Draft
                  </Button>
                  <Button variant="success" loading={saving} onClick={() => handleSave(true)}>
                    <CheckCircle2 className="h-4 w-4" />
                    Approve &amp; Publish Result
                  </Button>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
