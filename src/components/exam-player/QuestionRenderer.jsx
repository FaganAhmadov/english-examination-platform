import { Flag } from 'lucide-react';
import { cn } from '../../utils/formatters';

const OPTION_BASED_TYPES = new Set([
  'multiple_choice',
  'true_false_not_given',
  'yes_no_not_given',
  'matching',
  'matching_headings',
  'matching_information',
  'matching_features',
  'matching_sentence_endings',
]);

export function QuestionRenderer({
  question,
  value,
  isFlagged,
  isActive,
  onChange,
  onToggleFlag,
  onFocusQuestion,
  disabled = false,
}) {
  const hasOptions =
    OPTION_BASED_TYPES.has(question.question_type) &&
    Array.isArray(question.options) &&
    question.options.length > 0;

  return (
    <div
      id={`exam-question-${question.id}`}
      onClick={() => onFocusQuestion?.(question.id)}
      className={cn(
        'rounded-xl border bg-white p-4 transition-colors',
        isActive ? 'border-brand-400 ring-1 ring-brand-200' : 'border-slate-200'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="inline-flex h-6 min-w-[26px] shrink-0 items-center justify-center rounded-md bg-navy-900 px-1.5 text-xs font-bold text-white">
            {question.question_number}
          </span>
          <p className="text-sm font-medium leading-relaxed text-navy-900">{question.prompt}</p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFlag?.(question.id);
          }}
          disabled={disabled}
          title={isFlagged ? 'Remove review flag' : 'Mark for review'}
          aria-label={`Mark question ${question.question_number} for review`}
          className={cn(
            'shrink-0 rounded-md p-1.5 transition-colors',
            isFlagged
              ? 'bg-amber-100 text-amber-700'
              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
          )}
        >
          <Flag className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 pl-8">
        {hasOptions ? (
          <div className="space-y-2" role="radiogroup" aria-label={`Question ${question.question_number}`}>
            {question.options.map((opt) => {
              const selected = String(value || '') === String(opt.label);
              return (
                <label
                  key={opt.id || opt.label}
                  className={cn(
                    'flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors',
                    selected
                      ? 'border-brand-500 bg-brand-50 text-navy-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                    disabled && 'cursor-not-allowed opacity-70'
                  )}
                >
                  <input
                    type="radio"
                    name={`q-${question.id}`}
                    value={opt.label}
                    checked={selected}
                    disabled={disabled}
                    onChange={() => onChange(question.id, opt.label)}
                    className="mt-0.5 text-brand-600 focus:ring-brand-500"
                  />
                  <span>
                    <strong className="mr-1.5 font-semibold">{opt.label}.</strong>
                    {opt.option_text !== opt.label ? opt.option_text : ''}
                  </span>
                </label>
              );
            })}
          </div>
        ) : (
          <input
            type="text"
            value={value || ''}
            disabled={disabled}
            onChange={(e) => onChange(question.id, e.target.value)}
            placeholder="Type your answer..."
            aria-label={`Answer for question ${question.question_number}`}
            className="w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 shadow-xs placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        )}
      </div>
    </div>
  );
}
