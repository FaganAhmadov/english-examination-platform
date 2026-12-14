import { useState } from 'react';
import { BookOpen, Plus, Trash2, Edit3, Image as ImageIcon } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  deleteQuestion,
  deleteQuestionGroup,
  deleteReadingPassage,
  saveQuestionWithKey,
  upsertQuestionGroup,
  upsertReadingPassage,
} from '../../services/exams/builderService';
import { uploadExamMedia } from '../../services/supabase/storageService';
import { Card, Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Input, Select, Textarea } from '../common/FormFields';
import { QuestionEditorModal } from './QuestionEditorModal';
import { READING_QUESTION_TYPES } from '../../config/constants';

export function ReadingBuilderTab({ exam, section, passages, groups, questions, onRefresh }) {
  const toast = useToast();
  const [passageTitle, setPassageTitle] = useState('');
  const [passageContent, setPassageContent] = useState('');
  const [passageMedia, setPassageMedia] = useState([]);
  const [editingPassageId, setEditingPassageId] = useState(null);
  const [savingPassage, setSavingPassage] = useState(false);

  const [groupTitle, setGroupTitle] = useState('');
  const [groupInstructions, setGroupInstructions] = useState('');
  const [groupPassageId, setGroupPassageId] = useState(passages[0]?.id || '');
  const [groupType, setGroupType] = useState('true_false_not_given');

  const [modalState, setModalState] = useState({ open: false, groupId: null, question: null });

  if (!section) {
    return (
      <Card>
        <p className="text-sm text-slate-500">
          This examination mode does not include a Reading section.
        </p>
      </Card>
    );
  }

  const handlePassageImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadExamMedia({ file, examId: exam.id, folder: 'reading-images' });
      setPassageMedia((prev) => [...prev, uploaded.publicUrl]);
      toast.success('Image attached to passage');
    } catch (err) {
      toast.error('Upload failed', err.message);
    }
  };

  const handleSavePassage = async (e) => {
    e.preventDefault();
    if (!passageTitle.trim() || !passageContent.trim()) return;
    setSavingPassage(true);
    try {
      const paragraphs = passageContent
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

      await upsertReadingPassage({
        ...(editingPassageId ? { id: editingPassageId } : {}),
        exam_id: exam.id,
        section_id: section.id,
        title: passageTitle.trim(),
        content: passageContent,
        paragraphs,
        media_urls: passageMedia,
        order_index: editingPassageId ? undefined : passages.length,
      });

      setPassageTitle('');
      setPassageContent('');
      setPassageMedia([]);
      setEditingPassageId(null);
      toast.success('Reading passage saved');
      await onRefresh();
    } catch (err) {
      toast.error('Failed to save passage', err.message);
    } finally {
      setSavingPassage(false);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupTitle.trim()) return;
    try {
      await upsertQuestionGroup({
        exam_id: exam.id,
        section_id: section.id,
        passage_id: groupPassageId || passages[0]?.id || null,
        title: groupTitle.trim(),
        instructions: groupInstructions,
        question_type: groupType,
        order_index: groups.length,
      });
      setGroupTitle('');
      setGroupInstructions('');
      toast.success('Reading question group added');
      await onRefresh();
    } catch (err) {
      toast.error('Failed to add group', err.message);
    }
  };

  const handleSaveQuestion = async (payload) => {
    await saveQuestionWithKey({
      question: {
        ...payload.question,
        exam_id: exam.id,
        section_id: section.id,
        group_id: modalState.groupId,
      },
      options: payload.options,
      answerKey: payload.answerKey,
    });
    toast.success('Question saved');
    await onRefresh();
  };

  const nextQuestionNum =
    questions.length > 0 ? Math.max(...questions.map((q) => q.question_number)) + 1 : 1;

  return (
    <div className="space-y-6">
      {/* Passage Editor */}
      <Card>
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-brand-600" />
          <h2 className="text-lg font-semibold text-navy-900">
            {editingPassageId ? 'Edit Reading Passage' : 'Create Reading Passage'}
          </h2>
        </div>

        <form onSubmit={handleSavePassage} className="mt-4 space-y-4">
          <Input
            label="Passage Title"
            required
            placeholder="e.g. Passage 1: The Architecture of Urban Microclimates"
            value={passageTitle}
            onChange={(e) => setPassageTitle(e.target.value)}
          />
          <Textarea
            label="Passage Content (separate paragraphs with a blank line)"
            required
            rows={8}
            placeholder="Paste or write the full reading passage here..."
            value={passageContent}
            onChange={(e) => setPassageContent(e.target.value)}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <ImageIcon className="h-4 w-4 text-brand-600" />
              Attach Image / Diagram ({passageMedia.length})
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePassageImageUpload}
              />
            </label>
            <div className="flex gap-2">
              {editingPassageId && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setEditingPassageId(null);
                    setPassageTitle('');
                    setPassageContent('');
                    setPassageMedia([]);
                  }}
                >
                  Cancel Edit
                </Button>
              )}
              <Button type="submit" size="sm" loading={savingPassage}>
                {editingPassageId ? 'Update Passage' : 'Save Passage'}
              </Button>
            </div>
          </div>
        </form>

        {passages.length > 0 && (
          <div className="mt-6 space-y-2 border-t border-slate-200 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Saved Passages ({passages.length})
            </h3>
            {passages.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5"
              >
                <div>
                  <span className="text-sm font-semibold text-navy-900">
                    {idx + 1}. {p.title}
                  </span>
                  <span className="ml-2 text-xs text-slate-500">
                    ({p.paragraphs?.length || 1} paragraphs)
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={() => {
                      setEditingPassageId(p.id);
                      setPassageTitle(p.title);
                      setPassageContent(p.content);
                      setPassageMedia(p.media_urls || []);
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={async () => {
                      await deleteReadingPassage(p.id);
                      toast.success('Passage deleted');
                      onRefresh();
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Add Reading Question Group */}
      <Card>
        <h3 className="text-base font-semibold text-navy-900">Add Reading Question Group</h3>
        <form onSubmit={handleCreateGroup} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Group Title"
              required
              placeholder="e.g. Questions 1–6"
              value={groupTitle}
              onChange={(e) => setGroupTitle(e.target.value)}
            />
            <Select
              label="Question Type"
              value={groupType}
              onChange={(e) => setGroupType(e.target.value)}
              options={READING_QUESTION_TYPES.map((t) => ({ value: t.value, label: t.label }))}
            />
            <Select
              label="Linked Passage"
              value={groupPassageId}
              onChange={(e) => setGroupPassageId(e.target.value)}
              options={[
                { value: '', label: 'Select passage...' },
                ...passages.map((p) => ({ value: p.id, label: p.title })),
              ]}
            />
          </div>
          <Textarea
            label="Group Instructions"
            rows={2}
            placeholder="e.g. Do the following statements agree with the information given in Reading Passage 1?"
            value={groupInstructions}
            onChange={(e) => setGroupInstructions(e.target.value)}
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4" />
              Add Question Group
            </Button>
          </div>
        </form>
      </Card>

      {/* Existing Groups & Questions */}
      {groups.map((grp) => {
        const grpQuestions = questions
          .filter((q) => q.group_id === grp.id)
          .sort((a, b) => a.question_number - b.question_number);
        const linkedPassage = passages.find((p) => p.id === grp.passage_id);
        return (
          <Card key={grp.id} className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-semibold text-navy-900">{grp.title}</h4>
                  <Badge tone="blue">{grp.question_type.replace(/_/g, ' ')}</Badge>
                  {linkedPassage && <Badge tone="navy">{linkedPassage.title}</Badge>}
                </div>
                {grp.instructions && <p className="mt-1 text-xs text-slate-600">{grp.instructions}</p>}
              </div>
              <div className="flex gap-2">
                <Button
                  size="xs"
                  onClick={() =>
                    setModalState({ open: true, groupId: grp.id, question: null })
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Question
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={async () => {
                    await deleteQuestionGroup(grp.id);
                    toast.success('Group deleted');
                    onRefresh();
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                </Button>
              </div>
            </div>

            {grpQuestions.length === 0 ? (
              <p className="text-xs text-slate-500">No questions in this group yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {grpQuestions.map((q) => (
                  <div key={q.id} className="flex items-center justify-between gap-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-navy-900">
                        <span className="mr-2 font-bold text-brand-600">Q{q.question_number}.</span>
                        {q.prompt}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {q.points} pt(s) &middot; Accepted:{' '}
                        <span className="font-mono text-emerald-700">
                          {q.answerKey?.accepted_answers?.join(' | ') || 'Not set'}
                        </span>
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() =>
                          setModalState({ open: true, groupId: grp.id, question: q })
                        }
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={async () => {
                          await deleteQuestion(q.id);
                          toast.success('Question deleted');
                          onRefresh();
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );
      })}

      <QuestionEditorModal
        isOpen={modalState.open}
        onClose={() => setModalState({ open: false, groupId: null, question: null })}
        onSave={handleSaveQuestion}
        sectionType="reading"
        initialQuestion={modalState.question}
        defaultQuestionNumber={nextQuestionNum}
      />
    </div>
  );
}
