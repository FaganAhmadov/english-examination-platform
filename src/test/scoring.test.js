import { describe, expect, it } from 'vitest';
import { evaluateObjectiveAnswer, normalizeAnswer } from '../utils/scoring';
import { estimateIeltsBand } from '../config/constants';
import { countWords, formatCountdown } from '../utils/formatters';

describe('Answer normalization and objective scoring', () => {
  it('normalizes whitespace and case by default', () => {
    expect(normalizeAnswer('  The   Library  ')).toBe('the library');
  });

  it('respects caseSensitive option when enabled', () => {
    const key = {
      accepted_answers: ['London'],
      case_sensitive: true,
      normalize_whitespace: true,
    };
    expect(evaluateObjectiveAnswer('london', key).isCorrect).toBe(false);
    expect(evaluateObjectiveAnswer('London', key).isCorrect).toBe(true);
  });

  it('accepts alternative answer variations', () => {
    const key = {
      accepted_answers: ['1995', 'nineteen ninety-five'],
      case_sensitive: false,
      normalize_whitespace: true,
    };
    expect(evaluateObjectiveAnswer('1995', key).isCorrect).toBe(true);
    expect(evaluateObjectiveAnswer('Nineteen   Ninety-Five', key).isCorrect).toBe(true);
    expect(evaluateObjectiveAnswer('1996', key).isCorrect).toBe(false);
  });

  it('marks questions without answer keys as needing manual review', () => {
    expect(evaluateObjectiveAnswer('hello', { accepted_answers: [] })).toEqual({
      isCorrect: false,
      needsManualReview: true,
    });
  });
});

describe('Formatters and IELTS band estimator', () => {
  it('counts words accurately', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   one   two three\nfour  ')).toBe(4);
  });

  it('formats countdown timers', () => {
    expect(formatCountdown(65)).toBe('01:05');
    expect(formatCountdown(3661)).toBe('01:01:01');
  });

  it('estimates unofficial IELTS bands in 0.5 increments', () => {
    expect(estimateIeltsBand(40, 40)).toBe(9.0);
    expect(estimateIeltsBand(30, 40)).toBe(7.0);
    expect(estimateIeltsBand(0, 40)).toBe(2.5);
  });
});
