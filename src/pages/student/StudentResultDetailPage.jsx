import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Info } from 'lucide-react';
import { fetchStudentResultDetail } from '../../services/exams/examService';
import { Badge, Card } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/formatters';

export function StudentResultDetailPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudentResultDetail(attemptId)
      .then(setAttempt)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [attemptId]);

  if (loading) return <LoadingSpinner label="Loading result details..." />;
  if (!attempt) return <p className="text-sm text-red-600">Result not found.</p>;

  const res = attempt.exam_results;
  const isPublished = res?.status === 'published';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <button
        type="button"
        onClick={() => navigate('/student/results')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Results
      </button>

      <Card padding="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge tone={isPublished ? 'green' : 'amber'}>
              {isPublished ? 'Published Result' : 'Under Teacher Evaluation'}
            </Badge>
            <h1 className="mt-2 text-2xl font-bold text-navy-900">{attempt.exams?.title}</h1>
            <p className="mt-1 text-xs text-slate-500">
              Submitted {formatDateTime(attempt.submitted_at)}
            </p>
          </div>

          {isPublished && res?.estimated_band && (
            <div className="rounded-xl bg-navy-900 px-5 py-3 text-center text-white">
              <p className="text-[11px] uppercase tracking-wider text-slate-300">
                Unofficial Est. Band
              </p>
              <p className="mt-0.5 text-3xl font-bold">{res.estimated_band}</p>
            </div>
          )}
        </div>

        {isPublished ? (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Listening</p>
                <p className="mt-1 text-xl font-bold text-navy-900">
                  {res.listening_score} / {res.listening_max}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Reading</p>
                <p className="mt-1 text-xl font-bold text-navy-900">
                  {res.reading_score} / {res.reading_max}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Writing</p>
                <p className="mt-1 text-xl font-bold text-navy-900">
                  {res.writing_score} / {res.writing_max}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-xs text-emerald-700">Overall Score</p>
                <p className="mt-1 text-xl font-bold text-emerald-900">
                  {res.total_score} / {res.total_max} ({res.percentage}%)
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>
                Note: Any IELTS-style band shown on this platform is an unofficial estimate for practice and institutional tracking only. This platform does not issue official IELTS results.
              </span>
            </div>
          </>
        ) : (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <div className="flex items-center gap-2 font-semibold">
              <Award className="h-4 w-4" />
              Evaluation in Progress
            </div>
            <p className="mt-1 text-xs">
              Your submission has been recorded. Objective sections have been scored, and your Writing response is awaiting teacher review before final results are published.
            </p>
          </div>
        )}
      </Card>

      {/* Writing Feedback */}
      {isPublished &&
        (attempt.writing_submissions || []).map((sub) => {
          const tEval = Array.isArray(sub.teacher_evaluations)
            ? sub.teacher_evaluations[0]
            : sub.teacher_evaluations;
          const aiEval = Array.isArray(sub.ai_evaluations)
            ? sub.ai_evaluations[0]
            : sub.ai_evaluations;
          return (
            <Card key={sub.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-navy-900">
                  {sub.writing_tasks?.title || 'Writing Task'}
                </h2>
                {tEval && <Badge tone="green">Final Score: {tEval.final_score}</Badge>}
              </div>
              {tEval?.feedback && (
                <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
                  <strong className="block text-xs uppercase tracking-wider text-slate-500">
                    Teacher Feedback
                  </strong>
                  <p className="mt-1 whitespace-pre-wrap">{tEval.feedback}</p>
                </div>
              )}
              {aiEval && (
                <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-4 text-xs text-slate-700">
                  <strong className="block text-navy-900">AI Feedback Summary</strong>
                  {aiEval.grammar_feedback && <p className="mt-1">{aiEval.grammar_feedback}</p>}
                  {aiEval.vocabulary_feedback && <p className="mt-1">{aiEval.vocabulary_feedback}</p>}
                </div>
              )}
            </Card>
          );
        })}
    </div>
  );
}
