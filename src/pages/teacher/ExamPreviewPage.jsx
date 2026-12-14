import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchExamForBuilder } from '../../services/exams/builderService';
import { LoadingSpinner } from '../../components/common/EmptyState';
import { ExamPlayerShell } from '../../components/exam-player/ExamPlayerShell';

export function ExamPreviewPage() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState(null);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [writingResponses, setWritingResponses] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExamForBuilder(examId)
      .then((bundle) => {
        const sections = bundle.sections.map((sec) => ({
          ...sec,
          audio_files: bundle.audioFiles.filter((a) => a.section_id === sec.id),
          reading_passages: bundle.passages.filter((p) => p.section_id === sec.id),
          question_groups: bundle.questionGroups
            .filter((g) => g.section_id === sec.id)
            .map((g) => ({
              ...g,
              questions: bundle.questions.filter((q) => q.group_id === g.id),
            })),
          writing_tasks: bundle.writingTasks.filter((t) => t.section_id === sec.id),
        }));
        setSnapshot({ exam: bundle.exam, sections });
      })
      .finally(() => setLoading(false));
  }, [examId]);

  if (loading || !snapshot) {
    return <LoadingSpinner fullScreen label="Loading Examination Preview..." />;
  }

  return (
    <ExamPlayerShell
      examSnapshot={snapshot}
      answers={answers}
      flagged={flagged}
      writingResponses={writingResponses}
      secondsRemaining={(snapshot.exam.total_duration_minutes || 60) * 60}
      isPreview
      onAnswerChange={(qId, val) => setAnswers((p) => ({ ...p, [qId]: val }))}
      onToggleFlag={(qId) => setFlagged((p) => ({ ...p, [qId]: !p[qId] }))}
      onWritingChange={(tId, val) => setWritingResponses((p) => ({ ...p, [tId]: val }))}
      onExitPreview={() => navigate(`/teacher/exams/${examId}/builder`)}
    />
  );
}
