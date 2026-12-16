import { describe, expect, it, vi, beforeEach } from 'vitest';

const mockGetSession = vi.fn();
const mockRefreshSession = vi.fn();
const mockGetUser = vi.fn();
const mockFrom = vi.fn();

vi.mock('../services/supabase/client', () => ({
  requireSupabase: () => ({
    auth: {
      getSession: mockGetSession,
      refreshSession: mockRefreshSession,
      getUser: mockGetUser,
    },
    from: mockFrom,
  }),
}));

import { createExamWithDefaultSections } from '../services/exams/builderService';

describe('createExamWithDefaultSections auth & RLS pre-flight verification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('verifies session, live user, and teacher profile, and enforces authUser.id as created_by', async () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: 'tok', expires_at: futureExp } },
      error: null,
    });
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'teacher-uuid-1' } },
      error: null,
    });

    const insertExamMock = vi.fn().mockReturnValue({
      select: () => ({
        single: () =>
          Promise.resolve({
            data: { id: 'exam-123', exam_mode: 'reading', reading_duration_minutes: 60 },
            error: null,
          }),
      }),
    });
    const insertSectionsMock = vi.fn().mockResolvedValue({ error: null });

    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () =>
                Promise.resolve({
                  data: { id: 'teacher-uuid-1', role: 'teacher', status: 'active' },
                  error: null,
                }),
            }),
          }),
        };
      }
      if (table === 'exams') {
        return { insert: insertExamMock };
      }
      if (table === 'exam_sections') {
        return { insert: insertSectionsMock };
      }
      return {};
    });

    const exam = await createExamWithDefaultSections(
      { title: 'Test Exam', exam_mode: 'reading' },
      'stale-different-id'
    );

    expect(exam.id).toBe('exam-123');
    expect(insertExamMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Test Exam',
        created_by: 'teacher-uuid-1',
      })
    );
    expect(insertSectionsMock).toHaveBeenCalledTimes(1);
  });

  it('rejects non-teacher/non-admin profiles before attempting insert', async () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: 'tok', expires_at: futureExp } },
      error: null,
    });
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'student-uuid-1' } },
      error: null,
    });

    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () =>
                Promise.resolve({
                  data: { id: 'student-uuid-1', role: 'student', status: 'active' },
                  error: null,
                }),
            }),
          }),
        };
      }
      throw new Error(`Unexpected table ${table}`);
    });

    await expect(
      createExamWithDefaultSections({ title: 'Blocked' }, 'student-uuid-1')
    ).rejects.toThrow(/Teacher or Admin role is required/i);
  });

  it('refreshes expiring session before inserting', async () => {
    const expiredAt = Math.floor(Date.now() / 1000) - 10;
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: 'old', expires_at: expiredAt } },
      error: null,
    });
    mockRefreshSession.mockResolvedValue({
      data: { session: { access_token: 'fresh', expires_at: expiredAt + 3600 } },
      error: null,
    });
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'teacher-uuid-2' } },
      error: null,
    });

    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: () =>
                Promise.resolve({
                  data: { id: 'teacher-uuid-2', role: 'teacher', status: 'active' },
                  error: null,
                }),
            }),
          }),
        };
      }
      if (table === 'exams') {
        return {
          insert: () => ({
            select: () => ({
              single: () =>
                Promise.resolve({
                  data: { id: 'exam-456', exam_mode: 'writing', writing_duration_minutes: 60 },
                  error: null,
                }),
            }),
          }),
        };
      }
      if (table === 'exam_sections') {
        return { insert: () => Promise.resolve({ error: null }) };
      }
      return {};
    });

    const exam = await createExamWithDefaultSections({ title: 'Refreshed', exam_mode: 'writing' });
    expect(mockRefreshSession).toHaveBeenCalledTimes(1);
    expect(exam.id).toBe('exam-456');
  });
});
