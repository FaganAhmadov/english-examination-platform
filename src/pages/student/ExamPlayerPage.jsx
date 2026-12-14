import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AUTOSAVE_STATUS } from '../../config/constants';
import { useToast } from '../../context/ToastContext';
import {
  loadAttemptProgress,
  saveStudentAnswer,
  saveWritingSubmission,
  submitExamAttempt,
  updateAttemptCurrentSection,
} from '../../services/attempts/attemptService';
import { requestAiWritingEvaluation } from '../../services/evaluation/evaluationService';
import { countWords } from '../../utils/formatters';
import { LoadingSpinner } from '../../components/common/EmptyState';
import { ExamPlayerShell } from '../../components/exam-player/ExamPlayerShell';

export function ExamPlayerPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [writingResponses, setWritingResponses] = useState({});
  const [secondsRemaining, setSecondsRemaining] = useState(null);
  const [autosaveStatus, setAutosaveStatus] = useState(AUTOSAVE_STATUS.SAVED);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [loading, setLoading] = useState(true);

  const pendingAnswerTimers = useRef({});
  const pendingWritingTimers = useRef({});
  const submittedRef = useRef(false);

  // Network connectivity listener
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      setAutosaveStatus(AUTOSAVE_STATUS.RECONNECTING);
      setTimeout(() => setAutosaveStatus(AUTOSAVE_STATUS.SAVED), 1200);
    };
    const onOffline = () => {
      setIsOnline(false);
      setAutosaveStatus(AUTOSAVE_STATUS.OFFLINE);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Load attempt + saved answers for refresh recovery
  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const data = await loadAttemptProgress(attemptId);
        if (!active) return;

        if (data.attempt.status !== 'in_progress') {
          navigate(`/student/results/${attemptId}`, { replace: true });
          return;
        }

        setAttempt(data.attempt);

        const ansMap = {};
        const flagMap = {};
        data.answers.forEach((a) => {
          ansMap[a.question_id] = a.answer_value ?? '';
          flagMap[a.question_id] = Boolean(a.is_flagged);
        });
        setAnswers(ansMap);
        setFlagged(flagMap);

        const writeMap = {};
        data.writingSubmissions.forEach((w) => {
          writeMap[w.task_id] = w.response_text || '';
        });
        setWritingResponses(writeMap);

        const deadlineMs = new Date(data.attempt.server_deadline).getTime();
        setSecondsRemaining(Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000)));
      } catch (err) {
        toast.error('Unable to load examination', err.message);
        navigate('/student', { replace: true });
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [attemptId, navigate]);

  const handleSubmitExam = useCallback(
    async (isAuto = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      try {
        await submitExamAttempt({ attemptId, isAuto });

        // Trigger optional AI Writing evaluation if enabled on the exam
        if (attempt?.version_snapshot?.exam?.ai_evaluation_enabled) {
          const { writingSubmissions } = await loadAttemptProgress(attemptId);
          for (const sub of writingSubmissions) {
            if (sub.response_text?.trim()) {
              requestAiWritingEvaluation({ submissionId: sub.id, attemptId }).catch(() => {
                // Gracefully fall back to manual teacher queue if AI provider is unconfigured
              });
            }
          }
        }

        toast.success(
          isAuto ? 'Time expired — Examination auto-submitted' : 'Examination submitted',
          'Your answers have been recorded.'
        );
        navigate(`/student/results/${attemptId}`, { replace: true });
      } catch (err) {
        submittedRef.current = false;
        toast.error('Submission error', err.message);
      }
    },
    [attemptId, attempt, navigate, toast]
  );

  // Server-authoritative countdown timer
  useEffect(() => {
    if (!attempt?.server_deadline) return;
    const deadlineMs = new Date(attempt.server_deadline).getTime();

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
      setSecondsRemaining(remaining);
      if (remaining <= 0 && !submittedRef.current) {
        clearInterval(interval);
        handleSubmitExam(true);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [attempt?.server_deadline, handleSubmitExam]);

  const persistAnswer = useCallback(
    async (questionId, value, isFlagged) => {
      setAutosaveStatus(AUTOSAVE_STATUS.SAVING);
      try {
        await saveStudentAnswer({
          attemptId,
          questionId,
          answerValue: value,
          isFlagged,
        });
        setAutosaveStatus(AUTOSAVE_STATUS.SAVED);
      } catch {
        setAutosaveStatus(navigator.onLine ? AUTOSAVE_STATUS.FAILED : AUTOSAVE_STATUS.OFFLINE);
      }
    },
    [attemptId]
  );

  const handleAnswerChange = (questionId, value) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    const isFlag = Boolean(flagged[questionId]);
    clearTimeout(pendingAnswerTimers.current[questionId]);
    pendingAnswerTimers.current[questionId] = setTimeout(() => {
      persistAnswer(questionId, value, isFlag);
    }, 350);
  };

  const handleToggleFlag = (questionId) => {
    const nextFlag = !flagged[questionId];
    setFlagged((prev) => ({ ...prev, [questionId]: nextFlag }));
    persistAnswer(questionId, answers[questionId] ?? '', nextFlag);
  };

  const handleWritingChange = (taskId, text) => {
    setWritingResponses((prev) => ({ ...prev, [taskId]: text }));
    clearTimeout(pendingWritingTimers.current[taskId]);
    pendingWritingTimers.current[taskId] = setTimeout(async () => {
      setAutosaveStatus(AUTOSAVE_STATUS.SAVING);
      try {
        await saveWritingSubmission({
          attemptId,
          taskId,
          responseText: text,
          wordCount: countWords(text),
        });
        setAutosaveStatus(AUTOSAVE_STATUS.SAVED);
      } catch {
        setAutosaveStatus(navigator.onLine ? AUTOSAVE_STATUS.FAILED : AUTOSAVE_STATUS.OFFLINE);
      }
    }, 700);
  };

  if (loading || !attempt) {
    return <LoadingSpinner fullScreen label="Preparing Examination Workspace..." />;
  }

  return (
    <ExamPlayerShell
      examSnapshot={attempt.version_snapshot}
      answers={answers}
      flagged={flagged}
      writingResponses={writingResponses}
      secondsRemaining={secondsRemaining}
      autosaveStatus={autosaveStatus}
      isOnline={isOnline}
      onAnswerChange={handleAnswerChange}
      onToggleFlag={handleToggleFlag}
      onWritingChange={handleWritingChange}
      onSectionChange={(sec) => updateAttemptCurrentSection(attemptId, sec).catch(() => {})}
      onSubmitExam={() => handleSubmitExam(false)}
    />
  );
}
