import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenCheck,
  Clock,
  Wifi,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
  Headphones,
  BookOpen,
  PenTool,
  Send,
  Play,
  Pause,
  Volume2,
  Eye,
} from 'lucide-react';
import { AUTOSAVE_STATUS } from '../../config/constants';
import { cn, countWords, formatCountdown } from '../../utils/formatters';
import { TwoPanelWorkspace } from './TwoPanelWorkspace';
import { QuestionRenderer } from './QuestionRenderer';
import { QuestionNavigator } from './QuestionNavigator';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

function RestrictedAudioPlayer({ audioFile, allowSeek = false }) {
  const audioRef = useRef(null);
  const [playCount, setPlayCount] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const maxPlays = audioFile.max_plays || 0; // 0 = unlimited
  const limitReached = maxPlays > 0 && playCount >= maxPlays && !isPlaying;

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      if (limitReached) return;
      if (el.currentTime === 0 || el.ended) {
        setPlayCount((c) => c + 1);
      }
      el.play();
      setIsPlaying(true);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-brand-600" />
          <span className="text-sm font-semibold text-navy-900">{audioFile.title}</span>
        </div>
        <span className="text-xs font-medium text-slate-500">
          {maxPlays === 0 ? 'Unlimited plays' : `Plays: ${playCount} / ${maxPlays}`}
        </span>
      </div>

      {audioFile.instructions && (
        <p className="mt-1.5 text-xs text-slate-600">{audioFile.instructions}</p>
      )}

      <audio
        ref={audioRef}
        src={audioFile.public_url}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={() => setIsPlaying(false)}
      />

      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          disabled={limitReached}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white hover:bg-navy-800 disabled:opacity-40"
          aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
        </button>

        <div className="flex-1">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={progress}
            disabled={!allowSeek}
            onChange={(e) => {
              if (!allowSeek || !audioRef.current) return;
              audioRef.current.currentTime = Number(e.target.value);
            }}
            className="w-full accent-brand-600 disabled:cursor-default"
            aria-label="Audio progress"
          />
          <div className="mt-0.5 flex justify-between text-[11px] font-mono text-slate-500">
            <span>{formatCountdown(progress)}</span>
            <span>{formatCountdown(duration)}</span>
          </div>
        </div>
      </div>

      {limitReached && (
        <p className="mt-2 text-xs font-medium text-amber-700">
          Maximum playback limit ({maxPlays}) reached for this recording.
        </p>
      )}
    </div>
  );
}

/**
 * Reusable Examination Player Shell for both Live Student Attempts and Teacher Preview.
 */
export function ExamPlayerShell({
  examSnapshot,
  answers = {},
  flagged = {},
  writingResponses = {},
  secondsRemaining,
  autosaveStatus = AUTOSAVE_STATUS.SAVED,
  isOnline = true,
  isPreview = false,
  onAnswerChange,
  onToggleFlag,
  onWritingChange,
  onSectionChange,
  onSubmitExam,
  onExitPreview,
}) {
  const sections = examSnapshot?.sections || [];
  const examMeta = examSnapshot?.exam || {};
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);
  const [activePassageIdx, setActivePassageIdx] = useState(0);
  const [activeWritingIdx, setActiveWritingIdx] = useState(0);
  const [activeQuestionId, setActiveQuestionId] = useState(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const rightScrollRef = useRef(null);

  // Lock body scroll while examination player is active
  useEffect(() => {
    document.body.classList.add('exam-player-locked');
    return () => {
      document.body.classList.remove('exam-player-locked');
    };
  }, []);

  const currentSection = sections[activeSectionIdx] || null;
  const sectionType = currentSection?.section_type || 'reading';

  // Flatten questions in current section for Question Navigator & progress
  const currentSectionQuestions = useMemo(() => {
    if (!currentSection) return [];
    return (currentSection.question_groups || []).flatMap((g) => g.questions || []);
  }, [currentSection]);

  const allObjectiveQuestions = useMemo(
    () =>
      sections.flatMap((s) =>
        (s.question_groups || []).flatMap((g) => g.questions || [])
      ),
    [sections]
  );

  const answeredCount = useMemo(
    () =>
      allObjectiveQuestions.filter((q) => {
        const val = answers[q.id];
        return val !== undefined && val !== null && String(val).trim() !== '';
      }).length,
    [allObjectiveQuestions, answers]
  );

  const handleSelectQuestion = (questionId) => {
    setActiveQuestionId(questionId);
    const target = document.getElementById(`exam-question-${questionId}`);
    if (target && rightScrollRef.current) {
      target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmitExam?.();
    } finally {
      setSubmitting(false);
      setConfirmSubmitOpen(false);
    }
  };

  const isLowTime = secondsRemaining != null && secondsRemaining <= 300;
  const isCriticalTime = secondsRemaining != null && secondsRemaining <= 60;

  // Build Left & Right Panel Content per section type
  let leftTitle = 'Content';
  let rightTitle = 'Questions';
  let leftContent = null;
  let rightContent = null;

  if (sectionType === 'reading') {
    const passages = currentSection?.reading_passages || [];
    const activePassage = passages[activePassageIdx] || passages[0];
    leftTitle = 'Reading Passage';
    rightTitle = 'Reading Questions';

    leftContent = (
      <div className="space-y-5">
        {passages.length > 1 && (
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {passages.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActivePassageIdx(idx)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                  idx === activePassageIdx
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                )}
              >
                Passage {idx + 1}
              </button>
            ))}
          </div>
        )}

        {activePassage ? (
          <article className="prose prose-slate max-w-none">
            <h2 className="text-xl font-bold text-navy-900">{activePassage.title}</h2>
            {(activePassage.paragraphs?.length > 0
              ? activePassage.paragraphs
              : activePassage.content.split(/\n\s*\n/)
            ).map((para, i) => (
              <p key={i} className="mt-4 font-serif text-[15px] leading-7 text-slate-800">
                {para}
              </p>
            ))}
            {(activePassage.media_urls || []).map((url, idx) => (
              <img
                key={idx}
                src={url}
                alt={`Passage visual ${idx + 1}`}
                className="mt-4 max-h-96 rounded-lg border border-slate-200 object-contain"
              />
            ))}
          </article>
        ) : (
          <p className="text-sm text-slate-500">No reading passage added to this section yet.</p>
        )}
      </div>
    );

    const groups = currentSection?.question_groups || [];
    rightContent = (
      <div className="space-y-6">
        {groups.map((grp) => (
          <div key={grp.id} className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
              <h3 className="text-sm font-bold text-navy-900">{grp.title}</h3>
              {grp.instructions && (
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{grp.instructions}</p>
              )}
            </div>
            {(grp.questions || []).map((q) => (
              <QuestionRenderer
                key={q.id}
                question={q}
                value={answers[q.id]}
                isFlagged={Boolean(flagged[q.id])}
                isActive={activeQuestionId === q.id}
                onChange={onAnswerChange}
                onToggleFlag={onToggleFlag}
                onFocusQuestion={setActiveQuestionId}
              />
            ))}
          </div>
        ))}
      </div>
    );
  } else if (sectionType === 'listening') {
    const audioFiles = currentSection?.audio_files || [];
    const groups = currentSection?.question_groups || [];
    leftTitle = 'Listening Content';
    rightTitle = 'Listening Questions';

    leftContent = (
      <div className="space-y-5">
        <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
          <h2 className="text-base font-bold text-navy-900">{currentSection?.title}</h2>
          <p className="mt-1 text-xs text-slate-700">{currentSection?.instructions}</p>
        </div>

        {audioFiles.length === 0 ? (
          <p className="text-sm text-slate-500">No audio recordings uploaded for this section.</p>
        ) : (
          <div className="space-y-4">
            {audioFiles.map((af) => (
              <RestrictedAudioPlayer
                key={af.id}
                audioFile={af}
                allowSeek={currentSection?.playback_rules?.allow_seek !== false}
              />
            ))}
          </div>
        )}

        {/* Group diagrams / maps */}
        {groups
          .filter((g) => g.shared_context?.image_url)
          .map((g) => (
            <div key={g.id} className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="mb-2 text-xs font-semibold text-slate-600">{g.title} Diagram</p>
              <img
                src={g.shared_context.image_url}
                alt={g.title}
                className="max-h-96 w-full rounded-lg object-contain"
              />
            </div>
          ))}
      </div>
    );

    rightContent = (
      <div className="space-y-6">
        {groups.map((grp) => (
          <div key={grp.id} className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
              <h3 className="text-sm font-bold text-navy-900">{grp.title}</h3>
              {grp.instructions && (
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{grp.instructions}</p>
              )}
            </div>
            {(grp.questions || []).map((q) => (
              <QuestionRenderer
                key={q.id}
                question={q}
                value={answers[q.id]}
                isFlagged={Boolean(flagged[q.id])}
                isActive={activeQuestionId === q.id}
                onChange={onAnswerChange}
                onToggleFlag={onToggleFlag}
                onFocusQuestion={setActiveQuestionId}
              />
            ))}
          </div>
        ))}
      </div>
    );
  } else if (sectionType === 'writing') {
    const tasks = currentSection?.writing_tasks || [];
    const activeTask = tasks[activeWritingIdx] || tasks[0];
    leftTitle = 'Writing Task';
    rightTitle = 'Writing Response';

    const currentText = activeTask ? writingResponses[activeTask.id] || '' : '';
    const words = countWords(currentText);

    leftContent = (
      <div className="space-y-5">
        {tasks.length > 1 && (
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {tasks.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveWritingIdx(idx)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                  idx === activeWritingIdx
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                )}
              >
                Task {t.task_number}
              </button>
            ))}
          </div>
        )}

        {activeTask ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-navy-900">{activeTask.title}</h2>
                <span className="rounded-full bg-navy-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                  Min {activeTask.min_words} words
                </span>
              </div>
              {activeTask.instructions && (
                <p className="mt-2 text-xs italic text-slate-600">{activeTask.instructions}</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-800">
                {activeTask.prompt}
              </p>
            </div>

            {(activeTask.media_urls || []).map((url, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-white p-3">
                <img
                  src={url}
                  alt={`Writing Task ${activeTask.task_number} visual ${idx + 1}`}
                  className="max-h-96 w-full rounded object-contain"
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No writing tasks configured.</p>
        )}
      </div>
    );

    rightContent = activeTask ? (
      <div className="flex h-full flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
          <span className="text-sm font-semibold text-navy-900">
            Task {activeTask.task_number} Response
          </span>
          <div className="flex items-center gap-3 text-xs">
            <span
              className={cn(
                'font-semibold',
                words >= (activeTask.min_words || 0) ? 'text-emerald-700' : 'text-amber-700'
              )}
            >
              Word count: {words} / {activeTask.min_words} min
            </span>
          </div>
        </div>

        <textarea
          value={currentText}
          onChange={(e) => onWritingChange?.(activeTask.id, e.target.value)}
          placeholder="Write your response here..."
          aria-label={`Writing Task ${activeTask.task_number} response editor`}
          className="min-h-[340px] w-full flex-1 resize-none rounded-xl border border-slate-300 bg-white p-4 font-sans text-[15px] leading-relaxed text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
        />
      </div>
    ) : null;
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-100">
      {/* STICKY EXAMINATION HEADER */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-navy-800 bg-navy-900 px-3 py-2.5 text-white sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600">
            <BookOpenCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold sm:text-base">
              {examMeta.title || 'Examination'}
            </h1>
            <div className="flex items-center gap-2 text-[11px] text-slate-300">
              <span>
                Answered {answeredCount}/{allObjectiveQuestions.length}
              </span>
              <span>&middot;</span>
              <span className="inline-flex items-center gap-1">
                {isOnline ? (
                  <Wifi className="h-3 w-3 text-emerald-400" />
                ) : (
                  <WifiOff className="h-3 w-3 text-red-400" />
                )}
                {isOnline ? 'Online' : 'Offline'}
              </span>
              <span className="hidden sm:inline">&middot;</span>
              <span className="hidden sm:inline">
                {autosaveStatus === AUTOSAVE_STATUS.SAVING && 'Saving...'}
                {autosaveStatus === AUTOSAVE_STATUS.SAVED && 'Saved'}
                {autosaveStatus === AUTOSAVE_STATUS.OFFLINE && 'Connection lost'}
                {autosaveStatus === AUTOSAVE_STATUS.FAILED && 'Save failed (retrying)'}
              </span>
            </div>
          </div>
        </div>

        {/* Section Switcher */}
        <div className="order-3 flex w-full items-center gap-1 overflow-x-auto pt-1 sm:order-2 sm:w-auto sm:pt-0">
          {sections.map((sec, idx) => {
            const Icon =
              sec.section_type === 'listening'
                ? Headphones
                : sec.section_type === 'reading'
                ? BookOpen
                : PenTool;
            const allowSwitch = examMeta.navigation_rules?.allow_section_switch !== false;
            return (
              <button
                key={sec.id}
                type="button"
                disabled={!allowSwitch && idx !== activeSectionIdx}
                onClick={() => {
                  setActiveSectionIdx(idx);
                  onSectionChange?.(sec.section_type);
                }}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors',
                  idx === activeSectionIdx
                    ? 'bg-brand-600 text-white'
                    : 'bg-navy-800 text-slate-300 hover:bg-navy-700 hover:text-white disabled:opacity-50'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {sec.title}
              </button>
            );
          })}
        </div>

        {/* Timer & Submit */}
        <div className="order-2 flex items-center gap-2 sm:order-3 sm:gap-3">
          {secondsRemaining != null && (
            <div
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-sm font-bold',
                isCriticalTime
                  ? 'animate-pulse bg-red-600 text-white'
                  : isLowTime
                  ? 'bg-amber-500 text-navy-950'
                  : 'bg-navy-800 text-white'
              )}
              aria-label="Time remaining"
            >
              <Clock className="h-4 w-4" />
              {formatCountdown(secondsRemaining)}
            </div>
          )}

          {isPreview ? (
            <Button size="sm" variant="secondary" onClick={onExitPreview}>
              <Eye className="h-4 w-4" />
              Exit Preview
            </Button>
          ) : (
            <Button
              size="sm"
              variant="success"
              onClick={() => setConfirmSubmitOpen(true)}
            >
              <Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Submit Exam</span>
              <span className="sm:hidden">Submit</span>
            </Button>
          )}
        </div>
      </header>

      {/* TWO-PANEL WORKSPACE WITH INDEPENDENT SCROLLING */}
      <TwoPanelWorkspace
        leftTitle={leftTitle}
        rightTitle={rightTitle}
        leftContent={leftContent}
        rightContent={rightContent}
        activeSectionKey={`${sectionType}-${activePassageIdx}-${activeWritingIdx}`}
        rightScrollRef={rightScrollRef}
      />

      {/* QUESTION NAVIGATOR */}
      <QuestionNavigator
        questions={currentSectionQuestions}
        answers={answers}
        flagged={flagged}
        activeQuestionId={activeQuestionId}
        onSelectQuestion={handleSelectQuestion}
        allowJump={examMeta.navigation_rules?.allow_question_jump !== false}
      />

      {/* Submit Confirmation Modal */}
      <Modal
        isOpen={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        title="Submit Examination?"
        subtitle="Please review your completion status before final submission."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmSubmitOpen(false)}>
              Continue Working
            </Button>
            <Button variant="success" loading={submitting} onClick={handleConfirmSubmit}>
              <CheckCircle2 className="h-4 w-4" />
              Confirm &amp; Submit
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-slate-700">
          <p>
            You have answered <strong>{answeredCount}</strong> of{' '}
            <strong>{allObjectiveQuestions.length}</strong> objective questions.
          </p>
          {answeredCount < allObjectiveQuestions.length && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Some questions are still unanswered. Once submitted, you cannot edit your responses.</span>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
