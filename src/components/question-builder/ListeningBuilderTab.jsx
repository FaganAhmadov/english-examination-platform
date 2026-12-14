import { useState } from 'react';
import { Headphones, Plus, Trash2, Edit3, Upload, Image as ImageIcon } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  createAudioFile,
  deleteAudioFile,
  deleteQuestion,
  deleteQuestionGroup,
  saveQuestionWithKey,
  updateSection,
  upsertQuestionGroup,
} from '../../services/exams/builderService';
import { uploadExamMedia } from '../../services/supabase/storageService';
import { Card, Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Input, Select, Textarea } from '../common/FormFields';
import { QuestionEditorModal } from './QuestionEditorModal';
import { LISTENING_QUESTION_TYPES } from '../../config/constants';

export function ListeningBuilderTab({ exam, section, audioFiles, groups, questions, onRefresh }) {
  const toast = useToast();
  const [audioTitle, setAudioTitle] = useState('');
  const [audioInstructions, setAudioInstructions] = useState('');
  const [maxPlays, setMaxPlays] = useState(1);
  const [uploadingAudio, setUploadingAudio] = useState(false);

  const [groupTitle, setGroupTitle] = useState('');
  const [groupInstructions, setGroupInstructions] = useState('');
  const [groupAudioId, setGroupAudioId] = useState(audioFiles[0]?.id || '');
  const [groupType, setGroupType] = useState('multiple_choice');
  const [uploadingDiagram, setUploadingDiagram] = useState(false);
  const [diagramUrl, setDiagramUrl] = useState('');

  const [modalState, setModalState] = useState({ open: false, groupId: null, question: null });

  if (!section) {
    return (
      <Card>
        <p className="text-sm text-slate-500">
          This examination mode does not include a Listening section.
        </p>
      </Card>
    );
  }

  const handleAudioUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAudio(true);
    try {
      const uploaded = await uploadExamMedia({ file, examId: exam.id, folder: 'listening-audio' });
      await createAudioFile({
        exam_id: exam.id,
        section_id: section.id,
        title: audioTitle.trim() || file.name,
        instructions: audioInstructions,
        storage_path: uploaded.storagePath,
        public_url: uploaded.publicUrl,
        max_plays: Number(maxPlays),
        order_index: audioFiles.length,
      });
      setAudioTitle('');
      setAudioInstructions('');
      toast.success('Audio uploaded', 'Listening recording saved to Supabase Storage.');
      await onRefresh();
    } catch (err) {
      toast.error('Audio upload failed', err.message);
    } finally {
      setUploadingAudio(false);
    }
  };

  const handleDiagramUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDiagram(true);
    try {
      const uploaded = await uploadExamMedia({ file, examId: exam.id, folder: 'listening-diagrams' });
      setDiagramUrl(uploaded.publicUrl);
      toast.success('Diagram uploaded');
    } catch (err) {
      toast.error('Upload failed', err.message);
    } finally {
      setUploadingDiagram(false);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupTitle.trim()) return;
    try {
      await upsertQuestionGroup({
        exam_id: exam.id,
        section_id: section.id,
        audio_file_id: groupAudioId || audioFiles[0]?.id || null,
        title: groupTitle.trim(),
        instructions: groupInstructions,
        question_type: groupType,
        shared_context: diagramUrl ? { image_url: diagramUrl } : {},
        order_index: groups.length,
      });
      setGroupTitle('');
      setGroupInstructions('');
      setDiagramUrl('');
      toast.success('Question group added');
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
      {/* Section Playback Rules */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Headphones className="h-5 w-5 text-brand-600" />
            <h2 className="text-lg font-semibold text-navy-900">Listening Audio &amp; Playback Rules</h2>
          </div>
          <Badge tone="blue">{audioFiles.length} recordings</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Recording Section Title"
            placeholder="e.g. Part 1: Campus Accommodation"
            value={audioTitle}
            onChange={(e) => setAudioTitle(e.target.value)}
          />
          <Input
            label="Max Plays Allowed (0 = unlimited)"
            type="number"
            min={0}
            value={maxPlays}
            onChange={(e) => setMaxPlays(e.target.value)}
          />
          <div className="flex flex-col justify-end">
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800">
              <Upload className="h-4 w-4" />
              {uploadingAudio ? 'Uploading...' : 'Upload MP3 / Audio'}
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                disabled={uploadingAudio}
                onChange={handleAudioUpload}
              />
            </label>
          </div>
        </div>

        <Textarea
          label="Audio Instructions for Students (optional)"
          rows={2}
          placeholder="e.g. You will hear a conversation between a student and an accommodation officer..."
          value={audioInstructions}
          onChange={(e) => setAudioInstructions(e.target.value)}
        />

        {/* Playback policy toggle */}
        <div className="flex flex-wrap gap-4 border-t border-slate-100 pt-3 text-xs text-slate-700">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={section.playback_rules?.allow_seek !== false}
              onChange={async (e) => {
                await updateSection(section.id, {
                  playback_rules: { ...section.playback_rules, allow_seek: e.target.checked },
                });
                onRefresh();
              }}
            />
            Allow students to scrub/seek audio timeline
          </label>
        </div>

        {/* Uploaded audio list */}
        {audioFiles.length > 0 && (
          <div className="space-y-3 pt-2">
            {audioFiles.map((af) => (
              <div
                key={af.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-navy-900">{af.title}</span>
                    <Badge tone="neutral">
                      {af.max_plays === 0 ? 'Unlimited plays' : `Max ${af.max_plays} play(s)`}
                    </Badge>
                  </div>
                  {af.instructions && <p className="text-xs text-slate-600">{af.instructions}</p>}
                  <audio controls src={af.public_url} className="mt-2 w-full max-w-md" />
                </div>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={async () => {
                    await deleteAudioFile(af.id);
                    toast.success('Audio removed');
                    onRefresh();
                  }}
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Create Question Group */}
      <Card>
        <h3 className="text-base font-semibold text-navy-900">Add Listening Question Group</h3>
        <form onSubmit={handleCreateGroup} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Group Title"
              required
              placeholder="e.g. Questions 1–5"
              value={groupTitle}
              onChange={(e) => setGroupTitle(e.target.value)}
            />
            <Select
              label="Question Type"
              value={groupType}
              onChange={(e) => setGroupType(e.target.value)}
              options={LISTENING_QUESTION_TYPES.map((t) => ({ value: t.value, label: t.label }))}
            />
            <Select
              label="Associated Audio"
              value={groupAudioId}
              onChange={(e) => setGroupAudioId(e.target.value)}
              options={[
                { value: '', label: 'Select recording...' },
                ...audioFiles.map((a) => ({ value: a.id, label: a.title })),
              ]}
            />
          </div>
          <Textarea
            label="Group Instructions"
            rows={2}
            placeholder="e.g. Complete the form below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER."
            value={groupInstructions}
            onChange={(e) => setGroupInstructions(e.target.value)}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <ImageIcon className="h-4 w-4 text-brand-600" />
              {uploadingDiagram ? 'Uploading...' : diagramUrl ? 'Diagram Attached' : 'Attach Map / Diagram Image'}
              <input type="file" accept="image/*" className="hidden" onChange={handleDiagramUpload} />
            </label>
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4" />
              Add Question Group
            </Button>
          </div>
        </form>
      </Card>

      {/* Existing Question Groups & Questions */}
      {groups.map((grp) => {
        const grpQuestions = questions
          .filter((q) => q.group_id === grp.id)
          .sort((a, b) => a.question_number - b.question_number);
        return (
          <Card key={grp.id} className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-navy-900">{grp.title}</h4>
                  <Badge tone="blue">{grp.question_type.replace(/_/g, ' ')}</Badge>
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
        sectionType="listening"
        initialQuestion={modalState.question}
        defaultQuestionNumber={nextQuestionNum}
      />
    </div>
  );
}
