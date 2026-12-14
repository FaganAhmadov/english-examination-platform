import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Trash2, Edit3 } from 'lucide-react';
import {
  assignTeacherToExam,
  fetchAllExamsAdmin,
  fetchAllUsers,
  removeTeacherAssignment,
} from '../../services/admin/adminService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DataTable } from '../../components/common/DataTable';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { LoadingSpinner } from '../../components/common/EmptyState';

export function AdminExamsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [exams, setExams] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [exData, userData] = await Promise.all([fetchAllExamsAdmin(), fetchAllUsers()]);
      setExams(exData);
      setTeachers(userData.filter((u) => u.role === 'teacher' || u.role === 'admin'));
    } catch (err) {
      toast.error('Failed to load examinations', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAssign = async (examId) => {
    const teacherId = selectedTeacher[examId];
    if (!teacherId) return;
    try {
      await assignTeacherToExam(examId, teacherId, user.id);
      toast.success('Teacher assigned');
      load();
    } catch (err) {
      toast.error('Assignment failed', err.message);
    }
  };

  const handleRemove = async (assignmentId) => {
    try {
      await removeTeacherAssignment(assignmentId);
      toast.success('Assignment removed');
      load();
    } catch (err) {
      toast.error('Remove failed', err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Loading all examinations..." />;

  const columns = [
    {
      key: 'title',
      header: 'Examination',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-medium text-navy-900">{row.title}</p>
          <p className="text-xs text-slate-500">
            Owner: {row.creator?.full_name || row.creator?.email}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (row) => (
        <Badge tone={row.status === 'published' ? 'green' : row.status === 'draft' ? 'amber' : 'neutral'}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'assignments',
      header: 'Assigned Teachers',
      render: (row) => (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1">
            {(row.teacher_assignments || []).map((a) => (
              <span
                key={a.id}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
              >
                {a.profiles?.full_name || a.profiles?.email}
                <button
                  type="button"
                  onClick={() => handleRemove(a.id)}
                  className="text-slate-400 hover:text-red-600"
                  aria-label="Remove teacher"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <select
              value={selectedTeacher[row.id] || ''}
              onChange={(e) =>
                setSelectedTeacher((prev) => ({ ...prev, [row.id]: e.target.value }))
              }
              className="rounded border border-slate-300 px-2 py-1 text-xs"
            >
              <option value="">Assign teacher...</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name || t.email}
                </option>
              ))}
            </select>
            <Button size="xs" variant="secondary" onClick={() => handleAssign(row.id)}>
              <UserPlus className="h-3 w-3" />
            </Button>
          </div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Button
          size="xs"
          variant="secondary"
          onClick={() => navigate(`/teacher/exams/${row.id}/builder`)}
        >
          <Edit3 className="h-3.5 w-3.5" />
          Open Builder
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">All Examinations &amp; Teacher Assignments</h1>
        <p className="mt-1 text-sm text-slate-600">
          Assign teachers to manage and grade specific examinations.
        </p>
      </div>
      <DataTable columns={columns} data={exams} />
    </div>
  );
}
