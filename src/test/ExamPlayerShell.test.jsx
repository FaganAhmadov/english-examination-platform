import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ExamPlayerShell } from '../components/exam-player/ExamPlayerShell';

const MOCK_SNAPSHOT = {
  exam: {
    id: 'exam-1',
    title: 'Academic Practice Test 1',
    navigation_rules: { allow_section_switch: true, allow_question_jump: true },
  },
  sections: [
    {
      id: 'sec-read',
      section_type: 'reading',
      title: 'Reading',
      reading_passages: [
        {
          id: 'p-1',
          title: 'Urban Microclimates',
          paragraphs: ['Cities create their own microclimates through thermal mass.'],
        },
      ],
      question_groups: [
        {
          id: 'g-1',
          title: 'Questions 1–2',
          instructions: 'Choose TRUE, FALSE, or NOT GIVEN.',
          questions: [
            {
              id: 'q-1',
              question_number: 1,
              question_type: 'true_false_not_given',
              prompt: 'Cities alter local temperatures.',
              options: [
                { id: 'o-1', label: 'TRUE', option_text: 'TRUE' },
                { id: 'o-2', label: 'FALSE', option_text: 'FALSE' },
                { id: 'o-3', label: 'NOT GIVEN', option_text: 'NOT GIVEN' },
              ],
            },
            {
              id: 'q-2',
              question_number: 2,
              question_type: 'short_answer',
              prompt: 'What material stores heat in cities?',
              options: [],
            },
          ],
        },
      ],
    },
    {
      id: 'sec-write',
      section_type: 'writing',
      title: 'Writing',
      writing_tasks: [
        {
          id: 'wt-1',
          task_number: 1,
          title: 'Task 1 Essay',
          instructions: 'Write at least 150 words.',
          prompt: 'Summarize the chart.',
          min_words: 150,
        },
      ],
    },
  ],
};

function StatefulHarness() {
  const [answers, setAnswers] = useState({});
  const [writing, setWriting] = useState({});
  return (
    <ExamPlayerShell
      examSnapshot={MOCK_SNAPSHOT}
      answers={answers}
      writingResponses={writing}
      secondsRemaining={1800}
      onAnswerChange={(qId, val) => setAnswers((p) => ({ ...p, [qId]: val }))}
      onWritingChange={(tId, val) => setWriting((p) => ({ ...p, [tId]: val }))}
      onSubmitExam={vi.fn()}
    />
  );
}

describe('ExamPlayerShell two-panel layout and state preservation', () => {
  it('renders left passage and right questions with independent overflow-y-auto containers', () => {
    render(<StatefulHarness />);
    const leftPanel = screen.getByTestId('exam-left-panel');
    const rightPanel = screen.getByTestId('exam-right-panel');

    expect(leftPanel.className).toContain('overflow-y-auto');
    expect(rightPanel.className).toContain('overflow-y-auto');
    expect(leftPanel).toHaveTextContent('Urban Microclimates');
    expect(rightPanel).toHaveTextContent('Cities alter local temperatures.');
  });

  it('preserves answers when switching mobile tabs and sections', () => {
    render(<StatefulHarness />);

    const input = screen.getByLabelText('Answer for question 2');
    fireEvent.change(input, { target: { value: 'concrete' } });
    expect(input.value).toBe('concrete');

    // Switch to Writing section and type response
    fireEvent.click(screen.getByRole('button', { name: /Writing/i }));
    const editor = screen.getByLabelText('Writing Task 1 response editor');
    fireEvent.change(editor, { target: { value: 'This chart illustrates energy trends.' } });
    expect(screen.getByText(/Word count: 5/i)).toBeInTheDocument();

    // Switch back to Reading and verify answer is preserved
    fireEvent.click(screen.getByRole('button', { name: /Reading/i }));
    expect(screen.getByLabelText('Answer for question 2').value).toBe('concrete');
  });
});
