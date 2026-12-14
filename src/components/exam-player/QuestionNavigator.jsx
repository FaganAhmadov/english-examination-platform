import { cn } from '../../utils/formatters';

export function QuestionNavigator({
  questions = [],
  answers = {},
  flagged = {},
  activeQuestionId,
  onSelectQuestion,
  allowJump = true,
}) {
  if (questions.length === 0) return null;

  return (
    <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-2.5">
      <div className="flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-1.5">
          <span className="mr-2 hidden text-xs font-semibold uppercase tracking-wider text-slate-500 sm:inline">
            Questions
          </span>
          {questions.map((q) => {
            const val = answers[q.id];
            const isAnswered = val !== undefined && val !== null && String(val).trim() !== '';
            const isFlagged = Boolean(flagged[q.id]);
            const isCurrent = activeQuestionId === q.id;

            return (
              <button
                key={q.id}
                type="button"
                disabled={!allowJump}
                onClick={() => onSelectQuestion(q.id)}
                title={`Question ${q.question_number}${isFlagged ? ' (Marked for review)' : ''}`}
                className={cn(
                  'relative flex h-7 min-w-[28px] shrink-0 items-center justify-center rounded-md border px-1.5 text-xs font-semibold transition-colors',
                  isCurrent
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : isAnswered
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100',
                  !allowJump && 'cursor-default opacity-80'
                )}
              >
                {q.question_number}
                {isFlagged && (
                  <span
                    className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-500 ring-1 ring-white"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="hidden shrink-0 items-center gap-3 text-[11px] text-slate-500 lg:flex">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs border border-emerald-300 bg-emerald-50" />
            Answered
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs border border-slate-300 bg-white" />
            Unanswered
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Review
          </span>
        </div>
      </div>
    </div>
  );
}
