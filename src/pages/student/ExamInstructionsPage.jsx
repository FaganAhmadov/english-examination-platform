import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Clock,
  Headphones,
  BookOpen,
  PenTool,
  ShieldCheck,
  AlertCircle,
  Play,
  ArrowLeft,
} from 'lucide-react';
import { fetchExamOverview } from '../../services/exams/examService';
import { startOrResumeAttempt } from '../../services/attempts/attemptService';
import { Badge, Card } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { LoadingSpinner } from '../../components/common/EmptyState';
import { formatDuration } from '../../utils/formatters';

export function ExamInstructionsPage() {
  const { examId } = useParams();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('sessionId');
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchExamOverview(examId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [examId]);

  const handleStart = async () => {
    setError('');
    setStarting(true);
    try {
      const attempt = await startOrResumeAttempt({ examId, sessionId });
      navigate(`/exam-player/${attempt.id}`, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to start examination.');
      setStarting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading examination instructions..." />;
  if (!data?.exam) {
    return (
      <Card>
        <p className="text-sm text-red-600">{error || 'Examination not found.'}</p>
      </Card>
    );
  }

  const { exam, sections } = data;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <Card padding="p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="navy">
            {exam.test_format === 'academic' ? 'Academic' : 'General Training'}
          </Badge>
          <Badge tone="blue">{exam.exam_mode.replace('_', ' ')}</Badge>
          {sessionId && <Badge tone="green">Group Session</Badge>}
        </div>

        <h1 className="mt-3 text-2xl font-bold text-navy-900">{exam.title}</h1>
        {exam.description && <p className="mt-2 text-sm text-slate-600">{exam.description}</p>}

        {/* Key metrics */}
        <div className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Total Duration</p>
            <p className="mt-1 flex items-center gap-1.5 font-semibold text-navy-900">
              <Clock className="h-4 w-4 text-brand-600" />
              {formatDuration(exam.total_duration_minutes)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Maximum Score</p>
            <p className="mt-1 font-semibold text-navy-900">{exam.total_max_score} points</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Attempt Policy</p>
            <p className="mt-1 font-semibold text-navy-900">
              {exam.max_attempts > 0 ? `${exam.max_attempts} max attempts` : 'Unlimited practice'}
            </p>
          </div>
        </div>

        {/* Sections */}
        <div className="mt-6 space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Included Sections
          </h2>
          {sections.map((sec) => {
            const Icon =
              sec.section_type === 'listening'
                ? Headphones
                : sec.section_type === 'reading'
                ? BookOpen
                : PenTool;
            return (
              <div
                key={sec.id}
                className="flex items-start gap-3 rounded-xl border border-slate-200 p-4"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-900">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-navy-900">{sec.title}</h3>
                    <span className="text-xs font-medium text-slate-500">
                      {formatDuration(sec.duration_minutes)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{sec.instructions}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Examination Rules */}
        <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-navy-900">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="h-4 w-4 text-brand-600" />
            Examination Rules &amp; Autosave
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
            <li>Your countdown timer is tracked on the server and starts as soon as you click Start Examination.</li>
            <li>All answers and writing responses are saved automatically to the database.</li>
            <li>When time expires, your examination will be submitted automatically.</li>
            <li>Do not refresh or close the browser unnecessarily; if disconnected, your progress will recover automatically.</li>
          </ul>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <Button size="lg" onClick={handleStart} loading={starting}>
            <Play className="h-4 w-4" />
            Start Examination
          </Button>
        </div>
      </Card>
    </div>
  );
}
