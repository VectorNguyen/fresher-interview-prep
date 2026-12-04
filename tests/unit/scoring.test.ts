import { describe, expect, it } from 'vitest';
import {
  calculateQuestionScore,
  calculateSessionScores,
  calculateValidCitationRatio,
  computeHistoryAnalytics,
  toScore100,
  toScore100OrNull,
} from '../../shared/scoring';
import type { HistorySessionRecord } from '../../shared/types';

describe('shared/scoring (50/25/25, N-division, citation ratio, history analytics)', () => {
  it('computes exact question score with 50/25/25 weights', () => {
    expect(calculateQuestionScore(4, 3, 2)).toBe(3.25);
    expect(calculateQuestionScore(0, 0, 0)).toBe(0);
    expect(calculateQuestionScore(5, 5, 5)).toBe(5);
  });

  it('computes session scores dividing by N including skipped questions as 0/0/0', () => {
    const result = calculateSessionScores(
      [
        { status: 'answered', accuracy: 4, structure: 4, examples: 4 }, // 4.0
        { status: 'answered', accuracy: 4, structure: 3, examples: 2 }, // 3.25
        { status: 'answered', accuracy: 5, structure: 4, examples: 4 }, // 4.5
        { status: 'answered', accuracy: 3, structure: 3, examples: 2 }, // 2.75
        { status: 'skipped', accuracy: 0, structure: 0, examples: 0 }, // 0.0
      ],
      5
    );

    expect(result.answeredCount).toBe(4);
    expect(result.avgAccuracy).toBe(3.2); // 16/5
    expect(result.avgStructure).toBe(2.8); // 14/5
    expect(result.avgExamples).toBe(2.4); // 12/5
    expect(result.totalScore).toBe(2.9); // 14.5/5 = 2.9
  });

  it('computes valid citation ratio excluding skipped and missing_content', () => {
    expect(
      calculateValidCitationRatio([
        { citationStatus: 'verified' },
        { citationStatus: 'verified' },
        { citationStatus: 'unverified' },
        { citationStatus: 'missing_content' },
        { citationStatus: 'skipped' },
      ])
    ).toBe(0.667);

    expect(
      calculateValidCitationRatio([
        { citationStatus: 'missing_content' },
        { citationStatus: 'skipped' },
      ])
    ).toBe(1);
  });

  it('excludes in_progress/grading_failed/cancelled from history analytics and computes same role-level delta & weakest criterion', () => {
    const sessions: HistorySessionRecord[] = [
      {
        id: 's-cancelled',
        role: 'backend',
        level: 'intern',
        targetQuestionCount: 5,
        answeredCount: 0,
        status: 'cancelled',
        totalScore: null,
        avgAccuracy: null,
        avgStructure: null,
        avgExamples: null,
        startedAt: '2026-12-01T01:00:00Z',
        completedAt: null,
      },
      {
        id: 's1-be-int',
        role: 'backend',
        level: 'intern',
        targetQuestionCount: 5,
        answeredCount: 5,
        status: 'completed',
        totalScore: 3.2,
        avgAccuracy: 3.4,
        avgStructure: 3.2,
        avgExamples: 2.8,
        startedAt: '2026-12-01T02:00:00Z',
        completedAt: '2026-12-01T02:30:00Z',
      },
      {
        id: 's2-fe-int',
        role: 'frontend',
        level: 'intern',
        targetQuestionCount: 3,
        answeredCount: 3,
        status: 'completed',
        totalScore: 4.5,
        avgAccuracy: 4.5,
        avgStructure: 4.5,
        avgExamples: 4.5,
        startedAt: '2026-12-01T05:00:00Z',
        completedAt: '2026-12-01T05:20:00Z',
      },
      {
        id: 's3-be-int',
        role: 'backend',
        level: 'intern',
        targetQuestionCount: 5,
        answeredCount: 4,
        status: 'ended_early',
        totalScore: 3.8,
        avgAccuracy: 4.0,
        avgStructure: 3.8,
        avgExamples: 3.0,
        startedAt: '2026-12-02T02:00:00Z',
        completedAt: '2026-12-02T02:20:00Z',
      },
      {
        id: 's4-active',
        role: 'backend',
        level: 'intern',
        targetQuestionCount: 5,
        answeredCount: 1,
        status: 'in_progress',
        totalScore: null,
        avgAccuracy: null,
        avgStructure: null,
        avgExamples: null,
        startedAt: '2026-12-02T04:00:00Z',
        completedAt: null,
      },
      {
        id: 's5-failed',
        role: 'backend',
        level: 'intern',
        targetQuestionCount: 5,
        answeredCount: 3,
        status: 'grading_failed',
        totalScore: null,
        avgAccuracy: null,
        avgStructure: null,
        avgExamples: null,
        startedAt: '2026-12-02T05:00:00Z',
        completedAt: null,
      },
    ];

    const analytics = computeHistoryAnalytics(sessions, { role: 'all', level: 'all' });
    expect(analytics.finishedCount).toBe(3);
    expect(analytics.latestSessionId).toBe('s3-be-int');
    expect(analytics.latestScore).toBe(3.8);
    // Delta vs previous backend+intern (s1: 3.2), NOT frontend+intern (s2: 4.5)
    expect(analytics.latestDeltaSameRoleLevel).toBe(0.6);
    expect(analytics.deltaBySessionId['s3-be-int']).toBe(0.6);
    expect(analytics.deltaBySessionId['s2-fe-int']).toBeNull();
    expect(analytics.deltaBySessionId['s1-be-int']).toBeNull();
    expect(analytics.weakestCriterion).toBe('examples');
    expect(analytics.trendPoints.map((p) => p.sessionId)).toEqual([
      's1-be-int',
      's2-fe-int',
      's3-be-int',
    ]);
  });

  it('converts 0-5 scores cleanly to integer 0-100 display scale (AC-V2-20)', () => {
    expect(toScore100(3.8)).toBe(76);
    expect(toScore100(3.25)).toBe(65);
    expect(toScore100(0)).toBe(0);
    expect(toScore100(5)).toBe(100);
    expect(toScore100OrNull(null)).toBeNull();
    expect(toScore100OrNull(4.0)).toBe(80);
  });

  it('excludes practice sessions from Exam trend analytics and computes delta on Exam sessions only (AC-V2-21)', () => {
    const sessions: HistorySessionRecord[] = [
      {
        id: 'exam-1',
        role: 'fullstack',
        level: 'fresher',
        mode: 'exam',
        targetQuestionCount: 5,
        answeredCount: 5,
        status: 'completed',
        totalScore: 3.4,
        avgAccuracy: 3.4,
        avgStructure: 3.4,
        avgExamples: 3.4,
        startedAt: '2026-12-01T02:00:00Z',
        completedAt: '2026-12-01T02:30:00Z',
      },
      {
        id: 'practice-1',
        role: 'fullstack',
        level: 'fresher',
        mode: 'practice',
        targetQuestionCount: 5,
        answeredCount: 5,
        status: 'completed',
        totalScore: 4.8,
        avgAccuracy: 4.8,
        avgStructure: 4.8,
        avgExamples: 4.8,
        startedAt: '2026-12-02T02:00:00Z',
        completedAt: '2026-12-02T02:20:00Z',
      },
      {
        id: 'exam-2',
        role: 'fullstack',
        level: 'fresher',
        mode: 'exam',
        targetQuestionCount: 5,
        answeredCount: 5,
        status: 'completed',
        totalScore: 3.8,
        avgAccuracy: 4.0,
        avgStructure: 3.6,
        avgExamples: 3.6,
        startedAt: '2026-12-03T02:00:00Z',
        completedAt: '2026-12-03T02:30:00Z',
      },
    ];
    const analytics = computeHistoryAnalytics(sessions, { role: 'all', level: 'all' });
    expect(analytics.finishedCount).toBe(2);
    expect(analytics.trendPoints.map((p) => p.sessionId)).toEqual(['exam-1', 'exam-2']);
    expect(analytics.latestDeltaSameRoleLevel).toBe(0.4);
  });
});
