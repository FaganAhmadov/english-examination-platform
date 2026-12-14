import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  FileText,
  CheckCircle2,
  Archive,
  Edit3,
  Eye,
  Users,
  ClipboardCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  archiveExam,
  fetchTeacherExams,
  publishExam,
} from '../../services/exams/builderService';
import { StatCard } from '../../components/dashboard/StatCard';
import { Badge, Card } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState, LoadingSpinner } from '../../components/common/EmptyState';
import { formatDate, formatDuration } from '../../utils/formatters';

export function TeacherDashboard() {
  const { user, profile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [exams, setExams] = useState([]);
  const [tab, setTab] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadExams = async () => {
    try {
      const list = await fetchTeacherExams(user.id);
      setExams(list);
    } catch (err) {
      toast.error('Failed to load examinations', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, [user.id]);

  const handlePublish = async (examId) => {
    try {
      await publishExam(examId);
      toast.success('Examination published', 'Students can now access this examination.');
      loadExams();
    } catch (err) {
      toast.error('Publish failed', err.message);
    }
  };

  const handleArchive = async (examId) => {
    try {
      await archiveExam(examId);
      toast.success('Examination archived');
      loadExams();
    } catch (err) {
      toast.error('Archive failed', err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Loading teacher workspace..." />;

  const drafts = exams.filter((e) => e.status === 'draft');
  const published = exams.filter((e) => e.status === 'published');
  const archived = exams.filter((e) => e.status === 'archived');

  const filtered =
    tab === 'draft' ? drafts : tab === 'published' ? published : tab === 'archived' ? archived : exams;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">
            Teacher Workspace &middot; {profile?.full_name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Build examinations, manage group sessions, and evaluate student writing submissions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="secondary" onClick={() => navigate('/teacher/evaluations')}>
            <ClipboardCheck className="h-4 w-4 text-brand-600" />
            Writing Grading
          </Button>
          <Button variant="secondary" onClick={() => navigate('/teacher/sessions')}>
            <Users className="h-4 w-4 text-brand-600" />
            Group Sessions
          </Button>
          <Button onClick={() => navigate('/teacher/exams/new')}>
            <PlusCircle className="h-4 w-4" />
            Create New Examination
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Published Exams" value={published.length} icon={CheckCircle2} tone="green" />
        <StatCard title="Draft Exams" value={drafts.length} icon={FileText} tone="amber" />
        <StatCard title="Archived Exams" value={archived.length} icon={Archive} tone="navy" />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'all', label: `All (${exams.length})` },
          { key: 'published', label: `Published (${published.length})` },
          { key: 'draft', label: `Drafts (${drafts.length})` },
          { key: 'archived', label: `Archived (${archived.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
              tab === t.key
                ? 'bg-navy-900 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No examinations in this view"
          description="Create a new examination with Listening, Reading, and Writing sections using the Exam Builder."
          action={
            <Button onClick={() => navigate('/teacher/exams/new')}>
              <PlusCircle className="h-4 w-4" />
              Create New Examination
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((exam) => (
            <Card key={exam.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge
                      tone={
                        exam.status === 'published'
                          ? 'green'
                          : exam.status === 'draft'
                          ? 'amber'
                          : 'neutral'
                      }
                    >
                      {exam.status}
                    </Badge>
                    <Badge tone="navy">
                      {exam.test_format === 'academic' ? 'Academic' : 'General Training'}
                    </Badge>
                    <Badge tone="blue">{exam.exam_mode.replace('_', ' ')}</Badge>
                  </div>
                  <span className="text-xs text-slate-400">{formatDate(exam.updated_at)}</span>
                </div>

                <h3 className="mt-3 text-lg font-semibold text-navy-900">{exam.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                  {exam.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-500">
                  Duration: {formatDuration(exam.total_duration_minutes)} &middot; Max{' '}
                  {exam.total_max_score} pts
                </span>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={() => navigate(`/teacher/exams/${exam.id}/builder`)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Builder
                  </Button>
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={() => navigate(`/teacher/exams/${exam.id}/preview`)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </Button>
                  {exam.status !== 'published' && (
                    <Button size="xs" variant="success" onClick={() => handlePublish(exam.id)}>
                      Publish
                    </Button>
                  )}
                  {exam.status !== 'archived' && (
                    <Button size="xs" variant="ghost" onClick={() => handleArchive(exam.id)}>
                      Archive
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
