import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { createExamWithDefaultSections } from '../../services/exams/builderService';
import { Card } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Input, Select, Textarea } from '../../components/common/FormFields';

export function CreateExamWizardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'IELTS Mock Examination',
    test_format: 'academic',
    exam_mode: 'full_mock',
    difficulty: 'standard',
    total_duration_minutes: 150,
    listening_duration_minutes: 30,
    reading_duration_minutes: 60,
    writing_duration_minutes: 60,
    total_max_score: 100,
    passing_score: 60,
    max_attempts: 0,
    results_publish_mode: 'after_evaluation',
    ai_evaluation_enabled: false,
    manual_evaluation_enabled: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleModeChange = (mode) => {
    const defaults = {
      full_mock: { total: 150, l: 30, r: 60, w: 60 },
      listening: { total: 30, l: 30, r: 0, w: 0 },
      reading: { total: 60, l: 0, r: 60, w: 0 },
      writing: { total: 60, l: 0, r: 0, w: 60 },
    }[mode];
    setForm((prev) => ({
      ...prev,
      exam_mode: mode,
      total_duration_minutes: defaults.total,
      listening_duration_minutes: defaults.l,
      reading_duration_minutes: defaults.r,
      writing_duration_minutes: defaults.w,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      const exam = await createExamWithDefaultSections(form, user?.id);
      toast.success('Draft examination created', 'Now add Listening, Reading, and Writing content.');
      navigate(`/teacher/exams/${exam.id}/builder`);
    } catch (err) {
      setSubmitError(err.message || 'Could not create examination');
      toast.error('Could not create examination', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <button
        type="button"
        onClick={() => navigate('/teacher')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Teacher Dashboard
      </button>

      <Card padding="p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-navy-900">Create New Examination</h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure the examination structure and timing. You will add passages, audio, questions, and writing tasks in the Builder next.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <Input
            label="Examination Title"
            required
            placeholder="e.g. Academic IELTS Practice Test 04"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          />

          <Textarea
            label="Description & Instructions Summary"
            rows={3}
            placeholder="Describe the target level, sections included, and student guidance..."
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="IELTS Format"
              value={form.test_format}
              onChange={(e) => setForm((p) => ({ ...p, test_format: e.target.value }))}
              options={[
                { value: 'academic', label: 'Academic' },
                { value: 'general_training', label: 'General Training' },
              ]}
            />
            <Select
              label="Examination Mode"
              value={form.exam_mode}
              onChange={(e) => handleModeChange(e.target.value)}
              options={[
                { value: 'full_mock', label: 'Full Mock (L + R + W)' },
                { value: 'listening', label: 'Listening Only' },
                { value: 'reading', label: 'Reading Only' },
                { value: 'writing', label: 'Writing Only' },
              ]}
            />
            <Select
              label="Difficulty"
              value={form.difficulty}
              onChange={(e) => setForm((p) => ({ ...p, difficulty: e.target.value }))}
              options={[
                { value: 'beginner', label: 'Foundation' },
                { value: 'intermediate', label: 'Intermediate' },
                { value: 'standard', label: 'Standard IELTS' },
                { value: 'advanced', label: 'Advanced' },
              ]}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <Input
              label="Total Duration (min)"
              type="number"
              min={5}
              value={form.total_duration_minutes}
              onChange={(e) =>
                setForm((p) => ({ ...p, total_duration_minutes: Number(e.target.value) }))
              }
            />
            <Input
              label="Listening (min)"
              type="number"
              min={0}
              value={form.listening_duration_minutes}
              onChange={(e) =>
                setForm((p) => ({ ...p, listening_duration_minutes: Number(e.target.value) }))
              }
            />
            <Input
              label="Reading (min)"
              type="number"
              min={0}
              value={form.reading_duration_minutes}
              onChange={(e) =>
                setForm((p) => ({ ...p, reading_duration_minutes: Number(e.target.value) }))
              }
            />
            <Input
              label="Writing (min)"
              type="number"
              min={0}
              value={form.writing_duration_minutes}
              onChange={(e) =>
                setForm((p) => ({ ...p, writing_duration_minutes: Number(e.target.value) }))
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Total Max Score"
              type="number"
              min={1}
              value={form.total_max_score}
              onChange={(e) => setForm((p) => ({ ...p, total_max_score: Number(e.target.value) }))}
            />
            <Input
              label="Passing Score"
              type="number"
              min={0}
              value={form.passing_score}
              onChange={(e) => setForm((p) => ({ ...p, passing_score: Number(e.target.value) }))}
            />
            <Input
              label="Max Attempts (0 = unlimited)"
              type="number"
              min={0}
              value={form.max_attempts}
              onChange={(e) => setForm((p) => ({ ...p, max_attempts: Number(e.target.value) }))}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Results Publication"
              value={form.results_publish_mode}
              onChange={(e) => setForm((p) => ({ ...p, results_publish_mode: e.target.value }))}
              options={[
                { value: 'after_evaluation', label: 'After Evaluation Complete' },
                { value: 'immediate', label: 'Immediate (Objective Sections)' },
                { value: 'manual', label: 'Manual Teacher Release' },
              ]}
            />
            <div className="flex flex-col justify-end gap-2 pb-1">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.ai_evaluation_enabled}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, ai_evaluation_enabled: e.target.checked }))
                  }
                  className="rounded border-slate-300"
                />
                Enable optional AI Writing suggestions
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.manual_evaluation_enabled}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, manual_evaluation_enabled: e.target.checked }))
                  }
                  className="rounded border-slate-300"
                />
                Enable manual teacher Writing evaluation
              </label>
            </div>
          </div>

          {submitError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {submitError}
            </div>
          )}

          <div className="flex justify-end pt-4 border-t border-slate-200">
            <Button type="submit" loading={submitting}>
              Create Draft &amp; Open Builder
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
