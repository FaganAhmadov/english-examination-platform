import { useEffect, useState } from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Input, Select, Textarea } from '../common/FormFields';
import {
  LISTENING_QUESTION_TYPES,
  READING_QUESTION_TYPES,
} from '../../config/constants';

const OPTION_TYPES = new Set([
  'multiple_choice',
  'matching',
  'matching_headings',
  'matching_information',
  'matching_features',
  'matching_sentence_endings',
]);

export function QuestionEditorModal({
  isOpen,
  onClose,
  onSave,
  sectionType,
  initialQuestion,
  defaultQuestionNumber = 1,
}) {
  const typeOptions =
    sectionType === 'listening' ? LISTENING_QUESTION_TYPES : READING_QUESTION_TYPES;

  const [questionNumber, setQuestionNumber] = useState(defaultQuestionNumber);
  const [questionType, setQuestionType] = useState(typeOptions[0].value);
  const [prompt, setPrompt] = useState('');
  const [points, setPoints] = useState(1);
  const [requiresManualReview, setRequiresManualReview] = useState(false);
  const [options, setOptions] = useState([
    { label: 'A', option_text: '' },
    { label: 'B', option_text: '' },
    { label: 'C', option_text: '' },
  ]);
  const [acceptedAnswersText, setAcceptedAnswersText] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [normalizeWhitespace, setNormalizeWhitespace] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialQuestion) {
      setQuestionNumber(initialQuestion.question_number || defaultQuestionNumber);
      setQuestionType(initialQuestion.question_type || typeOptions[0].value);
      setPrompt(initialQuestion.prompt || '');
      setPoints(initialQuestion.points ?? 1);
      setRequiresManualReview(Boolean(initialQuestion.requires_manual_review));
      setOptions(
        initialQuestion.options?.length > 0
          ? initialQuestion.options.map((o) => ({ label: o.label, option_text: o.option_text }))
          : [
              { label: 'A', option_text: '' },
              { label: 'B', option_text: '' },
              { label: 'C', option_text: '' },
            ]
      );
      const ak = initialQuestion.answerKey;
      setAcceptedAnswersText(
        Array.isArray(ak?.accepted_answers) ? ak.accepted_answers.join(' | ') : ''
      );
      setCaseSensitive(Boolean(ak?.case_sensitive));
      setNormalizeWhitespace(ak?.normalize_whitespace !== false);
    } else {
      setQuestionNumber(defaultQuestionNumber);
      setQuestionType(typeOptions[0].value);
      setPrompt('');
      setPoints(1);
      setRequiresManualReview(false);
      setOptions([
        { label: 'A', option_text: '' },
        { label: 'B', option_text: '' },
        { label: 'C', option_text: '' },
      ]);
      setAcceptedAnswersText('');
      setCaseSensitive(false);
      setNormalizeWhitespace(true);
    }
  }, [isOpen, initialQuestion, defaultQuestionNumber, sectionType]);

  const handleTypeChange = (val) => {
    setQuestionType(val);
    if (val === 'true_false_not_given') {
      setOptions([
        { label: 'TRUE', option_text: 'TRUE' },
        { label: 'FALSE', option_text: 'FALSE' },
        { label: 'NOT GIVEN', option_text: 'NOT GIVEN' },
      ]);
    } else if (val === 'yes_no_not_given') {
      setOptions([
        { label: 'YES', option_text: 'YES' },
        { label: 'NO', option_text: 'NO' },
        { label: 'NOT GIVEN', option_text: 'NOT GIVEN' },
      ]);
    }
  };

  const moveOption = (idx, dir) => {
    const next = [...options];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setOptions(
      next.map((o, i) => ({ ...o, label: String.fromCharCode(65 + i) }))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const acceptedList = acceptedAnswersText
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);

      const useOptions =
        OPTION_TYPES.has(questionType) ||
        questionType === 'true_false_not_given' ||
        questionType === 'yes_no_not_given';

      await onSave({
        question: {
          ...(initialQuestion?.id ? { id: initialQuestion.id } : {}),
          question_number: Number(questionNumber),
          question_type: questionType,
          prompt,
          points: Number(points),
          requires_manual_review: requiresManualReview,
          order_index: Number(questionNumber),
        },
        options: useOptions ? options.filter((o) => o.option_text.trim()) : [],
        answerKey: {
          accepted_answers: acceptedList,
          case_sensitive: caseSensitive,
          normalize_whitespace: normalizeWhitespace,
        },
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const showOptionsEditor =
    OPTION_TYPES.has(questionType) ||
    questionType === 'true_false_not_given' ||
    questionType === 'yes_no_not_given';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialQuestion ? `Edit Question #${questionNumber}` : `Add Question #${questionNumber}`}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Question Number"
            type="number"
            min={1}
            required
            value={questionNumber}
            onChange={(e) => setQuestionNumber(e.target.value)}
          />
          <Select
            label="Question Type"
            value={questionType}
            onChange={(e) => handleTypeChange(e.target.value)}
            options={typeOptions.map((t) => ({ value: t.value, label: t.label }))}
          />
          <Input
            label="Points"
            type="number"
            min={0}
            step="0.5"
            required
            value={points}
            onChange={(e) => setPoints(e.target.value)}
          />
        </div>

        <Textarea
          label="Question Prompt"
          required
          rows={3}
          placeholder="Enter the question stem or sentence with ___ blank..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />

        {showOptionsEditor && (
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Answer Options
              </span>
              <Button
                size="xs"
                variant="secondary"
                onClick={() =>
                  setOptions((prev) => [
                    ...prev,
                    { label: String.fromCharCode(65 + prev.length), option_text: '' },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Option
              </Button>
            </div>
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={opt.label}
                  onChange={(e) =>
                    setOptions((prev) =>
                      prev.map((o, i) => (i === idx ? { ...o, label: e.target.value } : o))
                    )
                  }
                  className="w-20 rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold"
                />
                <input
                  type="text"
                  value={opt.option_text}
                  onChange={(e) =>
                    setOptions((prev) =>
                      prev.map((o, i) => (i === idx ? { ...o, option_text: e.target.value } : o))
                    )
                  }
                  placeholder={`Option ${opt.label} text`}
                  className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => moveOption(idx, -1)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                  aria-label="Move up"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveOption(idx, 1)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                  aria-label="Move down"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1 text-slate-400 hover:text-red-600"
                  aria-label="Remove option"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
          <Input
            label="Correct / Accepted Answers (separate alternatives with | )"
            placeholder="e.g. A  or  library | the library | university library"
            hint="For MCQ or T/F/NG, enter the option label (e.g. A, TRUE, NOT GIVEN). Separate multiple accepted text variations with |."
            value={acceptedAnswersText}
            onChange={(e) => setAcceptedAnswersText(e.target.value)}
          />
          <div className="flex flex-wrap gap-4 text-xs text-slate-700">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(e) => setCaseSensitive(e.target.checked)}
              />
              Case-sensitive matching
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={normalizeWhitespace}
                onChange={(e) => setNormalizeWhitespace(e.target.checked)}
              />
              Normalize extra whitespace
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={requiresManualReview}
                onChange={(e) => setRequiresManualReview(e.target.checked)}
              />
              Flag for manual teacher review
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save Question
          </Button>
        </div>
      </form>
    </Modal>
  );
}
