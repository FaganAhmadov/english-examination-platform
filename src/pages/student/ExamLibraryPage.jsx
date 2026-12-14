import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Clock, ArrowRight, BookOpen } from 'lucide-react';
import { fetchPublishedExams } from '../../services/exams/examService';
import { Badge, Card } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState, LoadingSpinner } from '../../components/common/EmptyState';
import { formatDuration } from '../../utils/formatters';

export function ExamLibraryPage() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [format, setFormat] = useState('all');
  const [mode, setMode] = useState('all');

  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedExams({ search, format, mode })
      .then((data) => {
        if (active) setExams(data);
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, format, mode]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Examination Library</h1>
        <p className="mt-1 text-sm text-slate-600">
          Choose a full mock examination or focused section practice.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or category..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
        <select
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          aria-label="Filter by format"
        >
          <option value="all">All Formats</option>
          <option value="academic">Academic</option>
          <option value="general_training">General Training</option>
        </select>
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          aria-label="Filter by mode"
        >
          <option value="all">All Modes</option>
          <option value="full_mock">Full Mock Exam</option>
          <option value="listening">Listening Practice</option>
          <option value="reading">Reading Practice</option>
          <option value="writing">Writing Practice</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading examinations..." />
      ) : exams.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No matching examinations"
          description="Try clearing your filters or check back after your teacher publishes new tests."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {exams.map((exam) => (
            <Card key={exam.id} className="flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="navy">
                    {exam.test_format === 'academic' ? 'Academic' : 'General Training'}
                  </Badge>
                  <Badge tone="blue">{exam.exam_mode.replace('_', ' ')}</Badge>
                  <Badge tone="neutral">{exam.difficulty}</Badge>
                </div>
                <h2 className="mt-3 text-lg font-semibold text-navy-900">{exam.title}</h2>
                <p className="mt-1 text-xs text-slate-500">{exam.category}</p>
                <p className="mt-2 line-clamp-3 text-sm text-slate-600">{exam.description}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDuration(exam.total_duration_minutes)}
                  </span>
                  <span>Max {exam.total_max_score} pts</span>
                </div>
                <Button
                  size="sm"
                  onClick={() => navigate(`/student/exam/${exam.id}/instructions`)}
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
