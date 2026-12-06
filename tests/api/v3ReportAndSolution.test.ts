import { describe, expect, it } from 'vitest';
import { createSession } from '../../api/_lib/sessionService';
import { finishSession, getSessionReport } from '../../api/_lib/lifecycleService';
import { getPracticeSolution, startQuestion, submitTimedAnswer } from '../../api/_lib/timedAnswerService';
import type { GeminiClientLike } from '../../api/_lib/gemini';
import { MemoryRepo } from './helpers/memoryRepo';

function makeRepo(): MemoryRepo {
  const repo = new MemoryRepo();
  const added = repo.addQuestions('frontend', 'intern', 3);
  added.forEach((q, idx) => {
    q.keyPoints = [`Ý chính A câu ${idx + 1}`, `Ý chính B câu ${idx + 1}`, `Ý chính C câu ${idx + 1}`];
    q.keyPointsVi = q.keyPoints;
    q.keyPointsEn = [`Key A Q${idx + 1}`, `Key B Q${idx + 1}`, `Key C Q${idx + 1}`];
    q.sampleAnswerVi = `Lời giải mẫu câu ${idx + 1}.`;
    q.sampleAnswerEn = `Sample solution Q${idx + 1}.`;
  });
  return repo;
}

function makeGradingGemini(covered: number[], missing: number[]): GeminiClientLike {
  return {
    models: {
      async generateContent() {
        return {
          text: JSON.stringify({
            scores: { accuracy: 4, structure: 4, examples: 3 },
            feedback: {
              accuracy: 'Nêu đúng ý A và C.',
              structure: 'Trình bày có bố cục.',
              examples: 'Có ví dụ cụ thể.',
            },
            evidence_quotes: [
              { criterion: 'accuracy', quote: 'giải thích rõ về ý chính', comment: 'Đúng.', missing_content: false },
              { criterion: 'structure', quote: 'em trình bày thành hai phần', comment: 'Rõ.', missing_content: false },
              { criterion: 'examples', quote: 'ví dụ thực tế trong dự án', comment: 'Tốt.', missing_content: false },
            ],
            is_off_topic: false,
            next_action: 'next_question',
            follow_up_question: null,
            covered_key_points: covered,
            missing_key_points: missing,
          }),
        };
      },
    },
  };
}

describe('Issue #77: Covered/Missing Key Points, Practice Solution & V3 Report (AC-V3-07, 08, 12)', () => {
  it('persists covered/missing key points from Gemini and maps them to text in GET /report', async () => {
    const repo = makeRepo();
    const deps = { repo, gemini: makeGradingGemini([0, 2], [1]) };

    const created = await createSession(deps, 'user-1', {
      role: 'frontend',
      level: 'intern',
      mode: 'exam',
      language: 'vi',
      targetQuestionCount: 3,
      answerSeconds: 60,
    });
    const sq1 = created.currentQuestion.sessionQuestionId;
    await startQuestion(deps, 'user-1', created.sessionId, sq1);

    await submitTimedAnswer(deps, 'user-1', created.sessionId, {
      sessionQuestionId: sq1,
      answerText: 'Em trình bày thành hai phần, giải thích rõ về ý chính kèm ví dụ thực tế trong dự án React.',
    });

    await finishSession(deps, 'user-1', created.sessionId, { mode: 'early_exit' });
    const report = await getSessionReport(deps, 'user-1', created.sessionId);

    expect(report.questions[0]?.coveredKeyPoints).toEqual([
      expect.stringContaining('Ý chính A'),
      expect.stringContaining('Ý chính C'),
    ]);
    expect(report.questions[0]?.missingKeyPoints).toEqual([expect.stringContaining('Ý chính B')]);
    expect(report.questions[0]?.transcript).toContain('giải thích rõ về ý chính');
    expect(report.questions[0]?.answerSource).toBe('text');
    expect(report.questions[0]?.gradingState).toBe('graded');
    expect(report.questions[0]?.referenceAnswer?.sampleAnswer).toContain('Lời giải mẫu');

    // Skipped question (Q2) lists all keyPoints under missingKeyPoints and null transcript
    expect(report.questions[1]?.status).toBe('skipped');
    expect(report.questions[1]?.coveredKeyPoints).toEqual([]);
    expect(report.questions[1]?.missingKeyPoints).toHaveLength(3);
    expect(report.questions[1]?.transcript).toBeNull();
  });

  it('enforces 3 security guards on GET /solution (owner, practice mode, submitted/skipped) with 0 Gemini calls', async () => {
    const repo = makeRepo();
    let geminiCalls = 0;
    const deps = {
      repo,
      gemini: {
        models: {
          async generateContent() {
            geminiCalls += 1;
            return makeGradingGemini([0], [1, 2]).models.generateContent({} as never);
          },
        },
      },
    };

    // 1. Exam session -> 403
    const exam = await createSession(deps, 'user-1', {
      role: 'frontend',
      level: 'intern',
      mode: 'exam',
      targetQuestionCount: 3,
      answerSeconds: 60,
    });
    await expect(
      getPracticeSolution(deps, 'user-1', exam.sessionId, { sessionQuestionId: exam.currentQuestion.sessionQuestionId })
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN_IN_EXAM' });

    // Cancel exam so user-1 can start practice
    await repo.updateSession(exam.sessionId, { status: 'cancelled' });

    // 2. Practice session: wrong user -> 404; future pending Q2 -> 409; current in_progress Q1 -> 200 with 0 Gemini calls
    const practice = await createSession(deps, 'user-1', {
      role: 'frontend',
      level: 'intern',
      mode: 'practice',
      language: 'en',
      targetQuestionCount: 3,
      answerSeconds: 60,
    });
    const sq1 = practice.currentQuestion.sessionQuestionId;
    const allSq = await repo.listSessionQuestions(practice.sessionId);
    const sq2 = allSq.find((q) => q.orderIndex === 2)!.id;

    await expect(getPracticeSolution(deps, 'user-2', practice.sessionId, { sessionQuestionId: sq1 })).rejects.toMatchObject({
      status: 404,
    });
    await expect(getPracticeSolution(deps, 'user-1', practice.sessionId, { sessionQuestionId: sq2 })).rejects.toMatchObject({
      status: 409,
      code: 'QUESTION_NOT_REACHED',
    });

    const callsBeforeSolution = geminiCalls;
    const solBeforeSubmit = await getPracticeSolution(deps, 'user-1', practice.sessionId, { sessionQuestionId: sq1 });
    expect(geminiCalls).toBe(callsBeforeSolution);
    expect(solBeforeSubmit.sampleAnswer).toContain('Sample solution');
    expect(solBeforeSubmit.keyPoints).toHaveLength(3);

    // Submit Q1 -> GET /solution still succeeds with 0 extra Gemini calls
    await startQuestion(deps, 'user-1', practice.sessionId, sq1);
    await submitTimedAnswer(deps, 'user-1', practice.sessionId, {
      sessionQuestionId: sq1,
      answerText: 'Em trình bày thành hai phần, giải thích rõ về ý chính kèm ví dụ thực tế trong dự án React.',
    });
    const callsAfterSubmit = geminiCalls;
    const sol = await getPracticeSolution(deps, 'user-1', practice.sessionId, { sessionQuestionId: sq1 });
    expect(geminiCalls).toBe(callsAfterSubmit);
    expect(sol.sampleAnswer).toContain('Sample solution');
    expect(sol.keyPoints).toHaveLength(3);
  });

  it('remains backward compatible with legacy V2 reports that have null covered/missing key points', async () => {
    const repo = makeRepo();
    const s = repo.addSession({
      user_id: 'user-1',
      role: 'frontend',
      level: 'intern',
      mode: 'exam',
      flow_version: 'v2',
      status: 'completed',
      answered_count: 1,
      total_score: 3.8,
      avg_accuracy: 4.0,
      avg_structure: 3.5,
      avg_examples: 3.5,
    });
    repo.sessionQuestions.push({
      id: '11111111-1111-4111-8111-111111111111',
      session_id: s.id,
      question_id: repo.questions[0]!.id,
      order_index: 1,
      status: 'answered',
      followup_count: 0,
      off_topic_warned: false,
      low_citation_confidence: false,
      skill_label: 'React',
      hint_used: false,
      question_started_at: null,
      covered_key_points: null,
      missing_key_points: null,
      final_accuracy: 4,
      final_structure: 4,
      final_examples: 3,
      final_score: 3.8,
    });

    const report = await getSessionReport({ repo }, 'user-1', s.id);
    expect(report.session.totalScore100).toBe(76);
    expect(report.questions[0]?.coveredKeyPoints).toEqual([]);
    expect(report.questions[0]?.missingKeyPoints).toEqual([]);
    expect(report.questions[0]?.gradingState).toBe('graded');
  });
});
