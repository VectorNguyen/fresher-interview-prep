import type {
  CitationStatus,
  Criterion,
  HistoryFilter,
  HistoryMetrics,
  HistorySessionRecord,
  QuestionStatus,
  TargetQuestionCount,
} from './types.js';

function roundTo1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

function roundTo3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

/** Quy đổi điểm nội bộ thang 0–5 sang điểm hiển thị thang 0–100 (AC-V2-20). */
export function toScore100(score5: number): number {
  const clamped = Math.max(0, Math.min(5, score5));
  return Math.round(clamped * 20);
}

export function toScore100OrNull(score5: number | null | undefined): number | null {
  if (score5 === null || score5 === undefined || !Number.isFinite(score5)) return null;
  return toScore100(score5);
}

export function calculateQuestionScore(
  accuracy: number,
  structure: number,
  examples: number
): number {
  return 0.5 * accuracy + 0.25 * structure + 0.25 * examples;
}

export interface SessionQuestionScoreInput {
  status: QuestionStatus;
  accuracy: number;
  structure: number;
  examples: number;
}

export interface SessionScoreAggregate {
  answeredCount: number;
  avgAccuracy: number;
  avgStructure: number;
  avgExamples: number;
  totalScore: number;
}

export function calculateSessionScores(
  questions: ReadonlyArray<SessionQuestionScoreInput>,
  targetCount: TargetQuestionCount
): SessionScoreAggregate {
  let answeredCount = 0;
  let sumAccuracy = 0;
  let sumStructure = 0;
  let sumExamples = 0;
  let sumQuestionScore = 0;

  for (const q of questions) {
    if (q.status === 'answered') {
      answeredCount += 1;
      sumAccuracy += q.accuracy;
      sumStructure += q.structure;
      sumExamples += q.examples;
      sumQuestionScore += calculateQuestionScore(q.accuracy, q.structure, q.examples);
    }
  }

  return {
    answeredCount,
    avgAccuracy: roundTo1(sumAccuracy / targetCount),
    avgStructure: roundTo1(sumStructure / targetCount),
    avgExamples: roundTo1(sumExamples / targetCount),
    totalScore: roundTo1(sumQuestionScore / targetCount),
  };
}

export function calculateValidCitationRatio(
  quotes: ReadonlyArray<{ citationStatus: CitationStatus }>
): number {
  let mandatoryCount = 0;
  let verifiedCount = 0;

  for (const q of quotes) {
    if (q.citationStatus === 'verified') {
      mandatoryCount += 1;
      verifiedCount += 1;
    } else if (q.citationStatus === 'unverified') {
      mandatoryCount += 1;
    }
  }

  if (mandatoryCount === 0) return 1;
  return roundTo3(verifiedCount / mandatoryCount);
}

export function computeHistoryAnalytics(
  sessions: ReadonlyArray<HistorySessionRecord>,
  filter: HistoryFilter = {}
): HistoryMetrics {
  const roleFilter = filter.role ?? 'all';
  const levelFilter = filter.level ?? 'all';

  const finished = sessions
    .filter((s) => {
      if (s.status !== 'completed' && s.status !== 'ended_early') return false;
      // Biểu đồ xu hướng & delta chỉ tính các buổi Thi thật (exam); mặc định buổi V1 không có mode là exam (AC-V2-21).
      if ((s.mode ?? 'exam') !== 'exam') return false;
      if (s.totalScore === null || s.avgAccuracy === null || s.avgStructure === null || s.avgExamples === null) {
        return false;
      }
      if (roleFilter !== 'all' && s.role !== roleFilter) return false;
      if (levelFilter !== 'all' && s.level !== levelFilter) return false;
      return true;
    })
    .sort((a, b) => {
      const timeA = Date.parse(a.completedAt ?? a.startedAt);
      const timeB = Date.parse(b.completedAt ?? b.startedAt);
      return timeA - timeB;
    });

  if (finished.length === 0) {
    return {
      finishedCount: 0,
      latestSessionId: null,
      latestScore: null,
      latestDeltaSameRoleLevel: null,
      avgAccuracy: null,
      avgStructure: null,
      avgExamples: null,
      weakestCriterion: null,
      avgCompletionRatio: null,
      avgAnsweredCount: null,
      avgTargetCount: null,
      trendPoints: [],
      deltaBySessionId: {},
    };
  }

  const lastScoreByRoleLevel = new Map<string, number>();
  const deltaBySessionId: Record<string, number | null> = {};

  let sumAccuracy = 0;
  let sumStructure = 0;
  let sumExamples = 0;
  let sumAnswered = 0;
  let sumTarget = 0;

  const trendPoints = finished.map((s) => {
    const key = `${s.role}:${s.level}`;
    const prev = lastScoreByRoleLevel.get(key);
    const totalScore = s.totalScore as number;
    const avgAccuracy = s.avgAccuracy as number;
    const avgStructure = s.avgStructure as number;
    const avgExamples = s.avgExamples as number;

    deltaBySessionId[s.id] = prev === undefined ? null : roundTo1(totalScore - prev);
    lastScoreByRoleLevel.set(key, totalScore);

    sumAccuracy += avgAccuracy;
    sumStructure += avgStructure;
    sumExamples += avgExamples;
    sumAnswered += s.answeredCount;
    sumTarget += s.targetQuestionCount;

    return {
      sessionId: s.id,
      dateIso: s.completedAt ?? s.startedAt,
      role: s.role,
      level: s.level,
      targetQuestionCount: s.targetQuestionCount,
      answeredCount: s.answeredCount,
      totalScore,
      avgAccuracy,
      avgStructure,
      avgExamples,
    };
  });

  const avgAccuracy = roundTo1(sumAccuracy / finished.length);
  const avgStructure = roundTo1(sumStructure / finished.length);
  const avgExamples = roundTo1(sumExamples / finished.length);

  const criterionPairs: Array<[Criterion, number]> = [
    ['accuracy', avgAccuracy],
    ['structure', avgStructure],
    ['examples', avgExamples],
  ];
  criterionPairs.sort((a, b) => a[1] - b[1]);
  const weakestCriterion = criterionPairs[0][0];

  const latest = finished[finished.length - 1];

  return {
    finishedCount: finished.length,
    latestSessionId: latest.id,
    latestScore: latest.totalScore,
    latestDeltaSameRoleLevel: deltaBySessionId[latest.id] ?? null,
    avgAccuracy,
    avgStructure,
    avgExamples,
    weakestCriterion,
    avgCompletionRatio: sumTarget > 0 ? roundTo3(sumAnswered / sumTarget) : null,
    avgAnsweredCount: roundTo1(sumAnswered / finished.length),
    avgTargetCount: roundTo1(sumTarget / finished.length),
    trendPoints,
    deltaBySessionId,
  };
}
