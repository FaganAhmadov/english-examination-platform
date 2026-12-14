import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchStudentAttempts } from '../../services/exams/examService';
import { Badge, Card } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState, LoadingSpinner } from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/formatters';

export function StudentResultsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudentAttempts(user.id)
      .then(setAttempts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user.id]);

  if (loading) return <LoadingSpinner label="Loading examination history..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Results &amp; Examination History</h1>
        <p className="mt-1 text-sm text-slate-600">
          View your scores, unofficial IELTS band estimates, and teacher feedback.
        </p>
      </div>

      {attempts.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No examination attempts yet"
          description="Complete an examination from the Exam Library to see your scores here."
          action={<Button onClick={() => navigate('/student/library')}>Browse Exam Library</Button>}
        />
      ) : (
        <div className="space-y-3">
          {attempts.map((att) => {
            const res = att.exam_results;
            return (
              <Card key={att.id} className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={res?.status === 'published' ? 'green' : 'amber'}>
                      {res?.status === 'published' ? 'Published' : att.status.replace('_', ' ')}
                    </Badge>
                    <Badge tone="neutral">{att.mode}</Badge>
                  </div>
                  <h2 className="mt-2 font-semibold text-navy-900">{att.exams?.title}</h2>
                  <p className="text-xs text-slate-500">
                    Started {formatDateTime(att.started_at)}
                    {att.submitted_at && ` · Submitted ${formatDateTime(att.submitted_at)}`}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {res?.status === 'published' && (
                    <div className="text-right">
                      <p className="text-lg font-bold text-navy-900">
                        {res.total_score} / {res.total_max} ({res.percentage}%)
                      </p>
                      {res.estimated_band && (
                        <p className="text-xs font-semibold text-brand-600">
                          Unofficial Est. Band: {res.estimated_band}
                        </p>
                      )}
                    </div>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate(`/student/results/${att.id}`)}
                  >
                    Details
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
