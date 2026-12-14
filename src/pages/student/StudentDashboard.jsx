import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Clock,
  CheckCircle2,
  KeyRound,
  ArrowRight,
  Award,
  Library,
  PlayCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchPublishedExams, fetchStudentAttempts } from '../../services/exams/examService';
import { StatCard } from '../../components/dashboard/StatCard';
import { Badge, Card } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState, LoadingSpinner } from '../../components/common/EmptyState';
import { formatDateTime, formatDuration } from '../../utils/formatters';

export function StudentDashboard() {
  const { profile, user } = useAuth();
  const [exams, setExams] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [examList, attemptList] = await Promise.all([
          fetchPublishedExams(),
          fetchStudentAttempts(user.id),
        ]);
        if (active) {
          setExams(examList);
          setAttempts(attemptList);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user.id]);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  const activeAttempts = attempts.filter((a) => a.status === 'in_progress');
  const completedAttempts = attempts.filter((a) => a.status !== 'in_progress');
  const publishedResults = completedAttempts.filter((a) => a.exam_results?.status === 'published');

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">
            Welcome back, {profile?.full_name || 'Student'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse published examinations, resume active attempts, or join a scheduled group session.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="secondary" onClick={() => navigate('/join')}>
            <KeyRound className="h-4 w-4 text-brand-600" />
            Join by Code
          </Button>
          <Button onClick={() => navigate('/student/library')}>
            <Library className="h-4 w-4" />
            Exam Library
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Available Exams" value={exams.length} icon={BookOpen} tone="blue" />
        <StatCard title="Active Attempts" value={activeAttempts.length} icon={Clock} tone="amber" />
        <StatCard title="Completed" value={completedAttempts.length} icon={CheckCircle2} tone="green" />
        <StatCard title="Published Results" value={publishedResults.length} icon={Award} tone="navy" />
      </div>

      {/* Active in-progress attempts */}
      {activeAttempts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-navy-900">Resume Active Examination</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {activeAttempts.map((att) => (
              <Card key={att.id} className="flex items-center justify-between gap-4 border-amber-200 bg-amber-50/40">
                <div>
                  <Badge tone="amber">In Progress</Badge>
                  <h3 className="mt-2 font-semibold text-navy-900">{att.exams?.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Deadline: {formatDateTime(att.server_deadline)}
                  </p>
                </div>
                <Button onClick={() => navigate(`/exam-player/${att.id}`)}>
                  <PlayCircle className="h-4 w-4" />
                  Resume
                </Button>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Available Examinations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-navy-900">Available Examinations</h2>
          <Link to="/student/library" className="text-sm font-medium text-brand-600 hover:text-brand-700">
            View all &rarr;
          </Link>
        </div>

        {exams.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No published examinations yet"
            description="Once your teacher publishes an examination, it will appear here automatically."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {exams.slice(0, 6).map((exam) => (
              <Card key={exam.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="navy">
                      {exam.test_format === 'academic' ? 'Academic' : 'General Training'}
                    </Badge>
                    <Badge tone="blue">{exam.exam_mode.replace('_', ' ')}</Badge>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-navy-900">{exam.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                    {exam.description || 'Complete online English examination.'}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDuration(exam.total_duration_minutes)}
                  </span>
                  <Button
                    size="sm"
                    onClick={() => navigate(`/student/exam/${exam.id}/instructions`)}
                  >
                    Start
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Recent Results */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-navy-900">Recent Examination History</h2>
          <Link to="/student/results" className="text-sm font-medium text-brand-600 hover:text-brand-700">
            All results &rarr;
          </Link>
        </div>
        {completedAttempts.length === 0 ? (
          <Card>
            <p className="text-sm text-slate-500">You have not submitted any examinations yet.</p>
          </Card>
        ) : (
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {completedAttempts.slice(0, 5).map((att) => {
              const res = att.exam_results;
              return (
                <div key={att.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <p className="font-medium text-navy-900">{att.exams?.title}</p>
                    <p className="text-xs text-slate-500">
                      Submitted {formatDateTime(att.submitted_at)} &middot; Mode: {att.mode}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {res?.status === 'published' ? (
                      <>
                        <Badge tone="green">
                          {res.total_score} / {res.total_max} ({res.percentage}%)
                        </Badge>
                        {res.estimated_band && (
                          <Badge tone="navy">Est. Band {res.estimated_band}</Badge>
                        )}
                      </>
                    ) : (
                      <Badge tone="amber">Under Evaluation</Badge>
                    )}
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => navigate(`/student/results/${att.id}`)}
                    >
                      View
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
