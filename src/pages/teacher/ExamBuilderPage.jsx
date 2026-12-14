import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  CheckCircle2,
  Settings,
  Headphones,
  BookOpen,
  PenTool,
  Save,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  fetchExamForBuilder,
  publishExam,
  updateExam,
} from '../../services/exams/builderService';
import { Badge, Card } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Input, Select, Textarea } from '../../components/common/FormFields';
import { LoadingSpinner } from '../../components/common/EmptyState';
import { ListeningBuilderTab } from '../../components/question-builder/ListeningBuilderTab';
import { ReadingBuilderTab } from '../../components/question-builder/ReadingBuilderTab';
import { WritingBuilderTab } from '../../components/question-builder/WritingBuilderTab';

export function ExamBuilderPage() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [bundle, setBundle] = useState(null);
  const [activeTab, setActiveTab] = useState('settings');
  const [loading, setLoading] = useState(true);
  const [savingMeta, setSavingMeta] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [settingsForm, setSettingsForm] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchExamForBuilder(examId);
      setBundle(data);
      setSettingsForm(data.exam);
    } catch (err) {
      toast.error('Failed to load exam', err.message);
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingMeta(true);
    try {
      await updateExam(examId, {
        title: settingsForm.title,
        description: settingsForm.description,
        category: settingsForm.category,
        test_format: settingsForm.test_format,
        total_duration_minutes: Number(settingsForm.total_duration_minutes),
        total_max_score: Number(settingsForm.total_max_score),
        passing_score: Number(settingsForm.passing_score),
        max_attempts: Number(settingsForm.max_attempts),
        results_publish_mode: settingsForm.results_publish_mode,
        ai_evaluation_enabled: settingsForm.ai_evaluation_enabled,
        manual_evaluation_enabled: settingsForm.manual_evaluation_enabled,
        navigation_rules: settingsForm.navigation_rules,
      });
      toast.success('Examination settings saved');
      await load();
    } catch (err) {
      toast.error('Save failed', err.message);
    } finally {
      setSavingMeta(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      await publishExam(examId);
      toast.success('Published!', 'A new immutable version snapshot has been published.');
      await load();
    } catch (err) {
      toast.error('Publish failed', err.message);
    } finally {
      setPublishing(false);
    }
  };

  if (loading || !bundle) return <LoadingSpinner label="Loading Exam Builder..." />;

  const { exam, sections, audioFiles, passages, questionGroups, questions, writingTasks, rubrics } =
    bundle;

  const listeningSec = sections.find((s) => s.section_type === 'listening');
  const readingSec = sections.find((s) => s.section_type === 'reading');
  const writingSec = sections.find((s) => s.section_type === 'writing');

  const tabs = [
    { id: 'settings', label: 'Settings', icon: Settings },
    ...(listeningSec
      ? [
          {
            id: 'listening',
            label: `Listening (${questions.filter((q) => q.section_id === listeningSec.id).length})`,
            icon: Headphones,
          },
        ]
      : []),
    ...(readingSec
      ? [
          {
            id: 'reading',
            label: `Reading (${questions.filter((q) => q.section_id === readingSec.id).length})`,
            icon: BookOpen,
          },
        ]
      : []),
    ...(writingSec
      ? [{ id: 'writing', label: `Writing (${writingTasks.length})`, icon: PenTool }]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <button
            type="button"
            onClick={() => navigate('/teacher')}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-navy-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Teacher Dashboard
          </button>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-navy-900">{exam.title}</h1>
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
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/teacher/exams/${exam.id}/preview`)}
          >
            <Eye className="h-4 w-4" />
            Preview Player
          </Button>
          <Button variant="success" size="sm" onClick={handlePublish} loading={publishing}>
            <CheckCircle2 className="h-4 w-4" />
            {exam.status === 'published' ? 'Publish New Version' : 'Publish Exam'}
          </Button>
        </div>
      </div>

      {/* Builder Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === t.id
                  ? 'bg-navy-900 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'settings' && settingsForm && (
        <Card>
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Examination Title"
                required
                value={settingsForm.title}
                onChange={(e) => setSettingsForm((p) => ({ ...p, title: e.target.value }))}
              />
              <Input
                label="Category"
                value={settingsForm.category}
                onChange={(e) => setSettingsForm((p) => ({ ...p, category: e.target.value }))}
              />
            </div>

            <Textarea
              label="Description"
              rows={3}
              value={settingsForm.description}
              onChange={(e) => setSettingsForm((p) => ({ ...p, description: e.target.value }))}
            />

            <div className="grid gap-4 sm:grid-cols-4">
              <Select
                label="Format"
                value={settingsForm.test_format}
                onChange={(e) => setSettingsForm((p) => ({ ...p, test_format: e.target.value }))}
                options={[
                  { value: 'academic', label: 'Academic' },
                  { value: 'general_training', label: 'General Training' },
                ]}
              />
              <Input
                label="Total Duration (min)"
                type="number"
                value={settingsForm.total_duration_minutes}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, total_duration_minutes: e.target.value }))
                }
              />
              <Input
                label="Max Score"
                type="number"
                value={settingsForm.total_max_score}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, total_max_score: e.target.value }))
                }
              />
              <Input
                label="Max Attempts (0 = ∞)"
                type="number"
                value={settingsForm.max_attempts}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, max_attempts: e.target.value }))
                }
              />
            </div>

            <div className="flex flex-wrap gap-5 pt-2 text-sm text-slate-700">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settingsForm.navigation_rules?.allow_section_switch !== false}
                  onChange={(e) =>
                    setSettingsForm((p) => ({
                      ...p,
                      navigation_rules: {
                        ...p.navigation_rules,
                        allow_section_switch: e.target.checked,
                      },
                    }))
                  }
                />
                Allow free section switching
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settingsForm.ai_evaluation_enabled}
                  onChange={(e) =>
                    setSettingsForm((p) => ({ ...p, ai_evaluation_enabled: e.target.checked }))
                  }
                />
                Enable optional AI Writing suggestions
              </label>
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <Button type="submit" loading={savingMeta}>
                <Save className="h-4 w-4" />
                Save Settings
              </Button>
            </div>
          </form>
        </Card>
      )}

      {activeTab === 'listening' && listeningSec && (
        <ListeningBuilderTab
          exam={exam}
          section={listeningSec}
          audioFiles={audioFiles.filter((a) => a.section_id === listeningSec.id)}
          groups={questionGroups.filter((g) => g.section_id === listeningSec.id)}
          questions={questions.filter((q) => q.section_id === listeningSec.id)}
          onRefresh={load}
        />
      )}

      {activeTab === 'reading' && readingSec && (
        <ReadingBuilderTab
          exam={exam}
          section={readingSec}
          passages={passages.filter((p) => p.section_id === readingSec.id)}
          groups={questionGroups.filter((g) => g.section_id === readingSec.id)}
          questions={questions.filter((q) => q.section_id === readingSec.id)}
          onRefresh={load}
        />
      )}

      {activeTab === 'writing' && writingSec && (
        <WritingBuilderTab
          exam={exam}
          section={writingSec}
          tasks={writingTasks.filter((t) => t.section_id === writingSec.id)}
          rubrics={rubrics}
          onRefresh={load}
        />
      )}
    </div>
  );
}
