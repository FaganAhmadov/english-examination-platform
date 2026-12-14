import { useEffect, useState } from 'react';
import { Plus, Users, KeyRound, Copy, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ROLES } from '../../config/constants';
import { fetchTeacherExams } from '../../services/exams/builderService';
import {
  createExamSession,
  fetchSessionParticipants,
  fetchTeacherSessions,
  updateSessionStatus,
} from '../../services/sessions/sessionService';
import { supabase } from '../../services/supabase/client';
import { Card, Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Input, Select } from '../../components/common/FormFields';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/formatters';

function generateCode() {
  return `EX-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
}

export function GroupSessionsPage() {
  const { user, role } = useAuth();
  const toast = useToast();
  const isAdmin = role === ROLES.ADMIN;

  const [sessions, setSessions] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [form, setForm] = useState({
    exam_id: '',
    title: '',
    access_code: generateCode(),
    starts_at: '',
    ends_at: '',
    duration_minutes: 60,
    max_capacity: 50,
  });

  const [monitorSession, setMonitorSession] = useState(null);
  const [participants, setParticipants] = useState([]);

  const load = async () => {
    try {
      const [sessList, examList] = await Promise.all([
        fetchTeacherSessions(user.id, isAdmin),
        fetchTeacherExams(user.id),
      ]);
      const published = examList.filter((e) => e.status === 'published');
      setSessions(sessList);
      setExams(published);
      if (published.length > 0 && !form.exam_id) {
        setForm((p) => ({
          ...p,
          exam_id: published[0].id,
          duration_minutes: published[0].total_duration_minutes || 60,
        }));
      }
    } catch (err) {
      toast.error('Failed to load sessions', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user.id]);

  // Realtime participant monitoring when modal is open
  useEffect(() => {
    if (!monitorSession || !supabase) return;
    const loadParticipants = () => {
      fetchSessionParticipants(monitorSession.id)
        .then(setParticipants)
        .catch(console.error);
    };
    loadParticipants();

    const channel = supabase
      .channel(`session-${monitorSession.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'session_participants',
          filter: `session_id=eq.${monitorSession.id}`,
        },
        loadParticipants
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [monitorSession]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.exam_id) {
      toast.error('No published examination selected');
      return;
    }
    setCreating(true);
    try {
      const selectedExam = exams.find((x) => x.id === form.exam_id);
      await createExamSession({
        exam_id: form.exam_id,
        exam_version_id: selectedExam?.current_version_id || null,
        title: form.title.trim(),
        access_code: form.access_code,
        starts_at: new Date(form.starts_at).toISOString(),
        ends_at: new Date(form.ends_at).toISOString(),
        duration_minutes: Number(form.duration_minutes),
        max_capacity: Number(form.max_capacity),
        status: 'active',
        created_by: user.id,
      });
      toast.success('Group session created', `Access code: ${form.access_code}`);
      setForm((p) => ({ ...p, title: '', access_code: generateCode() }));
      await load();
    } catch (err) {
      toast.error('Failed to create session', err.message);
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading group sessions..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Group Examination Sessions</h1>
        <p className="mt-1 text-sm text-slate-600">
          Schedule cohort examinations with unique access codes and monitor participants in real time.
        </p>
      </div>

      <Card>
        <h2 className="text-base font-semibold text-navy-900">Create New Group Session</h2>
        <form onSubmit={handleCreate} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Published Examination"
              value={form.exam_id}
              onChange={(e) => setForm((p) => ({ ...p, exam_id: e.target.value }))}
              options={
                exams.length > 0
                  ? exams.map((ex) => ({ value: ex.id, label: ex.title }))
                  : [{ value: '', label: 'Publish an exam first...' }]
              }
            />
            <Input
              label="Session Title"
              required
              placeholder="e.g. Cohort B — Friday Mock"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            />
            <div className="flex items-end gap-2">
              <Input
                label="Access Code"
                required
                className="flex-1 font-mono"
                value={form.access_code}
                onChange={(e) => setForm((p) => ({ ...p, access_code: e.target.value.toUpperCase() }))}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => setForm((p) => ({ ...p, access_code: generateCode() }))}
                title="Regenerate code"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <Input
              label="Starts At"
              type="datetime-local"
              required
              value={form.starts_at}
              onChange={(e) => setForm((p) => ({ ...p, starts_at: e.target.value }))}
            />
            <Input
              label="Ends At"
              type="datetime-local"
              required
              value={form.ends_at}
              onChange={(e) => setForm((p) => ({ ...p, ends_at: e.target.value }))}
            />
            <Input
              label="Duration (min)"
              type="number"
              min={5}
              value={form.duration_minutes}
              onChange={(e) => setForm((p) => ({ ...p, duration_minutes: e.target.value }))}
            />
            <Input
              label="Max Capacity"
              type="number"
              min={1}
              value={form.max_capacity}
              onChange={(e) => setForm((p) => ({ ...p, max_capacity: e.target.value }))}
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" loading={creating} disabled={exams.length === 0}>
              <Plus className="h-4 w-4" />
              Create Group Session
            </Button>
          </div>
        </form>
      </Card>

      {/* Sessions List */}
      <div className="grid gap-4 md:grid-cols-2">
        {sessions.map((s) => (
          <Card key={s.id} className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone={s.status === 'active' ? 'green' : 'neutral'}>{s.status}</Badge>
                  <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-navy-900">
                    <KeyRound className="h-3 w-3 text-brand-600" />
                    {s.access_code}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(s.access_code);
                      toast.info('Code copied', s.access_code);
                    }}
                    className="text-slate-400 hover:text-navy-900"
                    aria-label="Copy access code"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
                <h3 className="mt-2 font-semibold text-navy-900">{s.title}</h3>
                <p className="text-xs text-slate-500">{s.exams?.title}</p>
              </div>
              <div className="text-right text-xs text-slate-500">
                <span className="font-semibold text-navy-900">
                  {s.session_participants?.length || 0} / {s.max_capacity}
                </span>{' '}
                joined
              </div>
            </div>

            <div className="text-xs text-slate-600">
              Window: {formatDateTime(s.starts_at)} &rarr; {formatDateTime(s.ends_at)}
            </div>

            <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3">
              <Button size="xs" variant="secondary" onClick={() => setMonitorSession(s)}>
                <Users className="h-3.5 w-3.5" />
                Monitor Participants
              </Button>
              {s.status !== 'completed' && (
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={async () => {
                    await updateSessionStatus(s.id, 'completed');
                    toast.success('Session marked completed');
                    load();
                  }}
                >
                  End Session
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* Live Participant Monitor Modal */}
      <Modal
        isOpen={Boolean(monitorSession)}
        onClose={() => setMonitorSession(null)}
        title={`Participants — ${monitorSession?.title || ''}`}
        subtitle={`Access Code: ${monitorSession?.access_code || ''} (live updates enabled)`}
        maxWidth="max-w-2xl"
      >
        {participants.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No students have joined this session yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {participants.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-medium text-navy-900">
                    {p.profiles?.full_name || 'Student'}
                  </p>
                  <p className="text-xs text-slate-500">{p.profiles?.email}</p>
                </div>
                <Badge
                  tone={
                    p.status === 'submitted'
                      ? 'green'
                      : p.status === 'in_progress'
                      ? 'blue'
                      : 'neutral'
                  }
                >
                  {p.status}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
