import { useEffect, useState } from 'react';
import {
  Users,
  GraduationCap,
  FileText,
  CheckCircle2,
  KeyRound,
  ClipboardCheck,
  BarChart3,
  Clock,
} from 'lucide-react';
import { fetchAdminAnalytics } from '../../services/admin/adminService';
import { StatCard } from '../../components/dashboard/StatCard';
import { LoadingSpinner } from '../../components/common/EmptyState';

export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchAdminAnalytics()
      .then((data) => {
        if (active) setStats(data);
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading platform analytics..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Platform Administration</h1>
        <p className="mt-1 text-sm text-slate-600">
          Monitor platform-wide examinations, users, active sessions, and evaluation queues.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard title="Total Students" value={stats?.totalStudents ?? 0} icon={GraduationCap} tone="blue" />
        <StatCard title="Total Teachers" value={stats?.totalTeachers ?? 0} icon={Users} tone="navy" />
        <StatCard title="Published Exams" value={stats?.publishedExams ?? 0} subtitle={`${stats?.draftExams ?? 0} drafts`} icon={FileText} tone="green" />
        <StatCard title="Active Sessions" value={stats?.activeSessions ?? 0} icon={KeyRound} tone="blue" />
        <StatCard title="Pending Writing" value={stats?.pendingEvaluations ?? 0} icon={ClipboardCheck} tone="amber" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total Examinations" value={stats?.totalExams ?? 0} icon={FileText} tone="navy" />
        <StatCard
          title="Completed Attempts"
          value={stats?.completedAttempts ?? 0}
          subtitle={`${stats?.totalAttempts ?? 0} total started`}
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="Average Score"
          value={`${stats?.averagePercentage ?? 0}%`}
          subtitle="Across graded results"
          icon={BarChart3}
          tone="blue"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
          <Clock className="h-4 w-4 text-brand-600" />
          Free-Tier Infrastructure Notes
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          LexisExam runs on Supabase Free Tier (500 MB PostgreSQL, 1 GB Storage, 50,000 MAU) and Cloudflare Pages. Keep uploaded Listening MP3 files compressed (e.g., 64–96 kbps mono) to maximize storage capacity.
        </p>
      </div>
    </div>
  );
}
