import { useState } from 'react';
import { PenTool, Plus, Trash2, Edit3, Image as ImageIcon } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { deleteWritingTask, upsertWritingTask } from '../../services/exams/builderService';
import { uploadExamMedia } from '../../services/supabase/storageService';
import { Card, Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Input, Select, Textarea } from '../common/FormFields';
import { WRITING_TASK_TYPES } from '../../config/constants';

export function WritingBuilderTab({ exam, section, tasks, rubrics, onRefresh }) {
  const toast = useToast();
  const [editingId, setEditingId] = useState(null);
  const [taskNumber, setTaskNumber] = useState(1);
  const [taskType, setTaskType] = useState('academic_task_1');
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [instructions, setInstructions] = useState(
    'You should spend about 20 minutes on this task. Write at least 150 words.'
  );
  const [prompt, setPrompt] = useState('');
  const [minWords, setMinWords] = useState(150);
  const [maxWords, setMaxWords] = useState('');
  const [timeMinutes, setTimeMinutes] = useState(20);
  const [maxScore, setMaxScore] = useState(9);
  const [rubricId, setRubricId] = useState(rubrics[0]?.id || '');
  const [mediaUrls, setMediaUrls] = useState([]);
  const [saving, setSaving] = useState(false);

  if (!section) {
    return (
      <Card>
        <p className="text-sm text-slate-500">
          This examination mode does not include a Writing section.
        </p>
      </Card>
    );
  }

  const resetForm = () => {
    setEditingId(null);
    setTaskNumber(tasks.length === 0 ? 1 : 2);
    setTaskType(tasks.length === 0 ? 'academic_task_1' : 'academic_task_2');
    setTitle('');
    setTopic('');
    setInstructions('You should spend about 20 minutes on this task. Write at least 150 words.');
    setPrompt('');
    setMinWords(150);
    setMaxWords('');
    setTimeMinutes(20);
    setMaxScore(9);
    setMediaUrls([]);
  };

  const handleUploadChart = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadExamMedia({ file, examId: exam.id, folder: 'writing-charts' });
      setMediaUrls((prev) => [...prev, uploaded.publicUrl]);
      toast.success('Visual chart/diagram attached');
    } catch (err) {
      toast.error('Upload failed', err.message);
    }
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!title.trim() || !prompt.trim()) return;
    setSaving(true);
    try {
      await upsertWritingTask({
        ...(editingId ? { id: editingId } : {}),
        exam_id: exam.id,
        section_id: section.id,
        task_number: Number(taskNumber),
        task_type: taskType,
        title: title.trim(),
        topic,
        instructions,
        prompt,
        media_urls: mediaUrls,
        min_words: Number(minWords),
        max_words: maxWords ? Number(maxWords) : null,
        time_allocation_minutes: Number(timeMinutes),
        max_score: Number(maxScore),
        rubric_id: rubricId || null,
        order_index: Number(taskNumber) - 1,
      });
      toast.success('Writing task saved');
      resetForm();
      await onRefresh();
    } catch (err) {
      toast.error('Failed to save writing task', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center gap-2">
          <PenTool className="h-5 w-5 text-brand-600" />
          <h2 className="text-lg font-semibold text-navy-900">
            {editingId ? 'Edit Writing Task' : 'Add Writing Task'}
          </h2>
        </div>

        <form onSubmit={handleSaveTask} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Task Number"
              value={taskNumber}
              onChange={(e) => {
                const n = Number(e.target.value);
                setTaskNumber(n);
                if (n === 2) {
                  setMinWords(250);
                  setTimeMinutes(40);
                } else {
                  setMinWords(150);
                  setTimeMinutes(20);
                }
              }}
              options={[
                { value: 1, label: 'Writing Task 1' },
                { value: 2, label: 'Writing Task 2' },
              ]}
            />
            <Select
              label="IELTS Task Type"
              value={taskType}
              onChange={(e) => setTaskType(e.target.value)}
              options={WRITING_TASK_TYPES}
            />
            <Select
              label="Evaluation Rubric"
              value={rubricId}
              onChange={(e) => setRubricId(e.target.value)}
              options={[
                { value: '', label: 'Default IELTS Rubric' },
                ...rubrics.map((r) => ({ value: r.id, label: r.name })),
              ]}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Task Title"
              required
              placeholder="e.g. Academic Writing Task 1: Renewable Energy Share"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input
              label="Writing Topic"
              placeholder="e.g. Energy & Environment"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>

          <Textarea
            label="Instructions"
            rows={2}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />

          <Textarea
            label="Task Prompt"
            required
            rows={5}
            placeholder="Enter the full prompt or essay question..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />

          <div className="grid gap-4 sm:grid-cols-4">
            <Input
              label="Min Words"
              type="number"
              min={50}
              value={minWords}
              onChange={(e) => setMinWords(e.target.value)}
            />
            <Input
              label="Max Words (optional)"
              type="number"
              value={maxWords}
              onChange={(e) => setMaxWords(e.target.value)}
            />
            <Input
              label="Time Allocation (min)"
              type="number"
              min={5}
              value={timeMinutes}
              onChange={(e) => setTimeMinutes(e.target.value)}
            />
            <Input
              label="Max Score"
              type="number"
              min={1}
              step="0.5"
              value={maxScore}
              onChange={(e) => setMaxScore(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <ImageIcon className="h-4 w-4 text-brand-600" />
              Attach Chart / Graph / Diagram ({mediaUrls.length})
              <input type="file" accept="image/*" className="hidden" onChange={handleUploadChart} />
            </label>
            <div className="flex gap-2">
              {editingId && (
                <Button variant="secondary" size="sm" onClick={resetForm}>
                  Cancel
                </Button>
              )}
              <Button type="submit" size="sm" loading={saving}>
                <Plus className="h-4 w-4" />
                {editingId ? 'Update Task' : 'Save Writing Task'}
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {tasks.map((t) => (
        <Card key={t.id} className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Badge tone="navy">Task {t.task_number}</Badge>
                <Badge tone="blue">{t.task_type.replace(/_/g, ' ')}</Badge>
                <span className="text-xs text-slate-500">
                  Min {t.min_words} words &middot; {t.time_allocation_minutes} min &middot; Max {t.max_score} pts
                </span>
              </div>
              <h3 className="mt-2 font-semibold text-navy-900">{t.title}</h3>
            </div>
            <div className="flex gap-1.5">
              <Button
                size="xs"
                variant="secondary"
                onClick={() => {
                  setEditingId(t.id);
                  setTaskNumber(t.task_number);
                  setTaskType(t.task_type);
                  setTitle(t.title);
                  setTopic(t.topic || '');
                  setInstructions(t.instructions || '');
                  setPrompt(t.prompt);
                  setMinWords(t.min_words);
                  setMaxWords(t.max_words || '');
                  setTimeMinutes(t.time_allocation_minutes);
                  setMaxScore(t.max_score);
                  setRubricId(t.rubric_id || '');
                  setMediaUrls(t.media_urls || []);
                }}
              >
                <Edit3 className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="xs"
                variant="ghost"
                onClick={async () => {
                  await deleteWritingTask(t.id);
                  toast.success('Writing task deleted');
                  onRefresh();
                }}
              >
                <Trash2 className="h-3.5 w-3.5 text-red-500" />
              </Button>
            </div>
          </div>
          <p className="whitespace-pre-wrap text-sm text-slate-700">{t.prompt}</p>
        </Card>
      ))}
    </div>
  );
}
