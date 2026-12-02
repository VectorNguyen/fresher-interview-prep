import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GeminiClientLike } from '../../api/_lib/gemini';
import { ApiError } from '../../api/_lib/http';
import {
  cancelSession,
  createSession,
  finishSession,
  regradeSession,
  skipFollowup,
  skipQuestion,
  submitAnswer,
  type ServiceDeps,
} from '../../api/_lib/sessionService';
import type { SessionQuestionRow } from '../../api/_lib/sessionRepo';
import { countQuotaUsedSessions } from '../../shared/quota';
import { MemoryRepo } from './helpers/memoryRepo';

const USER = 'user-a';
const OTHER = 'user-b';
const NOW = Date.parse('2026-12-02T03:00:00.000Z');

const ANSWER =
  'Index B-Tree giúp tìm kiếm nhanh hơn. Đầu tiên là khái niệm, sau đó là nhược điểm. Ví dụ bảng users tìm theo email.';

const GOOD_QUOTES = [
  { criterion: 'accuracy', quote: 'Index B-Tree giúp tìm kiếm nhanh hơn', comment: 'ok', missing_content: false },
  { criterion: 'structure', quote: 'Đầu tiên là khái niệm', comment: 'ok', missing_content: false },
  { criterion: 'examples', quote: 'Ví dụ bảng users tìm theo email', comment: 'ok', missing_content: false },
];
const BAD_QUOTES = GOOD_QUOTES.map((q) => ({ ...q, quote: 'đoạn này không hề có trong bài làm' }));

function gradingJson(opts: {
  next?: 'follow_up' | 'next_question';
  followUp?: string | null;
  scores?: [number, number, number];
  quotes?: 'good' | 'bad';
}) {
  const [a, s, e] = opts.scores ?? [4, 3, 3];
  return JSON.stringify({
    scores: { accuracy: a, structure: s, examples: e },
    feedback: { accuracy: 'Đúng cơ chế.', structure: 'Có trình tự.', examples: 'Có ví dụ thực tế.' },
    evidence_quotes: opts.quotes === 'bad' ? BAD_QUOTES : GOOD_QUOTES,
    is_off_topic: false,
    next_action: opts.next ?? 'next_question',
    follow_up_question: opts.followUp ?? null,
  });
}

/** Mock Gemini theo nội dung prompt: trả JSON hoặc ném lỗi (không retry) cho từng câu hỏi. */
function scriptedGemini(decide: (contents: string) => string | Error) {
  const generateContent = vi.fn(async (params: { contents?: unknown }) => {
    const out = decide(String(params.contents ?? ''));
    if (out instanceof Error) throw out;
    return { text: out };
  });
  const client = { models: { generateContent } } as unknown as GeminiClientLike;
  return { client, generateContent };
}

let repo: MemoryRepo;

function deps(gemini?: GeminiClientLike): ServiceDeps {
  return { repo, gemini, now: () => NOW, random: () => 0.42 };
}

async function expectApiError(p: Promise<unknown>, status: number, code: string) {
  await expect(p).rejects.toBeInstanceOf(ApiError);
  await p.catch((e: ApiError) => {
    expect(e.status).toBe(status);
    expect(e.code).toBe(code);
  });
}

async function newSession(count: 3 | 5 | 7 = 3) {
  const res = await createSession(deps(), USER, { role: 'backend', level: 'intern', targetQuestionCount: count });
  const sqs = await repo.listSessionQuestions(res.sessionId);
  return { sessionId: res.sessionId, sqs };
}

function sqStatus(id: string) {
  return repo.sessionQuestions.find((q) => q.id === id)!.status;
}

function sessionRow(id: string) {
  return repo.sessions.find((s) => s.id === id)!;
}

beforeEach(() => {
  repo = new MemoryRepo();
  repo.addQuestions('backend', 'intern', 10);
});

describe('POST /skip (AC-14, AC-29)', () => {
  it('đánh dấu skipped, mở câu kế tiếp, không gọi Gemini', async () => {
    const { client, generateContent } = scriptedGemini(() => gradingJson({}));
    const { sessionId, sqs } = await newSession();
    const res = await skipQuestion(deps(client), USER, sessionId, {
      sessionQuestionId: sqs[0].id,
      confirmCancelIfEmpty: false,
    });
    expect(res.outcome).toBe('next_question');
    if (res.outcome !== 'next_question') return;
    expect(res.nextQuestion.sessionQuestionId).toBe(sqs[1].id);
    expect(sqStatus(sqs[0].id)).toBe('skipped');
    expect(sqStatus(sqs[1].id)).toBe('in_progress');
    expect(generateContent).not.toHaveBeenCalled();
  });

  it('AC-29: bỏ qua câu N khi M = 0 → cần xác nhận, xác nhận thì cancelled và không trừ quota', async () => {
    const { sessionId, sqs } = await newSession();
    await skipQuestion(deps(), USER, sessionId, { sessionQuestionId: sqs[0].id, confirmCancelIfEmpty: false });
    await skipQuestion(deps(), USER, sessionId, { sessionQuestionId: sqs[1].id, confirmCancelIfEmpty: false });

    const ask = await skipQuestion(deps(), USER, sessionId, {
      sessionQuestionId: sqs[2].id,
      confirmCancelIfEmpty: false,
    });
    expect(ask.outcome).toBe('confirm_cancel_required');
    expect(sqStatus(sqs[2].id)).toBe('in_progress');
    expect(sessionRow(sessionId).status).toBe('in_progress');

    const done = await skipQuestion(deps(), USER, sessionId, {
      sessionQuestionId: sqs[2].id,
      confirmCancelIfEmpty: true,
    });
    expect(done.outcome).toBe('cancelled');
    expect(sessionRow(sessionId).status).toBe('cancelled');
    const used = countQuotaUsedSessions(
      repo.sessions.map((s) => ({ status: s.status, startedAt: s.started_at })),
      new Date(NOW)
    );
    expect(used).toBe(0);
  });

  it('bỏ qua câu N khi đã có M ≥ 1 → ready_to_finish', async () => {
    const { client } = scriptedGemini(() => gradingJson({}));
    const { sessionId, sqs } = await newSession();
    await submitAnswer(deps(client), USER, sessionId, { sessionQuestionId: sqs[0].id, answerText: ANSWER });
    await skipQuestion(deps(), USER, sessionId, { sessionQuestionId: sqs[1].id, confirmCancelIfEmpty: false });
    const res = await skipQuestion(deps(), USER, sessionId, {
      sessionQuestionId: sqs[2].id,
      confirmCancelIfEmpty: false,
    });
    expect(res).toEqual({ outcome: 'ready_to_finish', answeredCount: 1 });
  });

  it('câu không ở trạng thái in_progress → 409; phiên người khác → 404', async () => {
    const { sessionId, sqs } = await newSession();
    await expectApiError(
      skipQuestion(deps(), USER, sessionId, { sessionQuestionId: sqs[1].id, confirmCancelIfEmpty: false }),
      409,
      'INVALID_SESSION_STATE'
    );
    await expectApiError(
      skipQuestion(deps(), OTHER, sessionId, { sessionQuestionId: sqs[0].id, confirmCancelIfEmpty: false }),
      404,
      'SESSION_NOT_FOUND'
    );
  });
});

describe('POST /cancel (AC-15)', () => {
  it('M = 0 → cancelled', async () => {
    const { sessionId } = await newSession();
    await expect(cancelSession(deps(), USER, sessionId)).resolves.toEqual({ sessionId, status: 'cancelled' });
    expect(sessionRow(sessionId).status).toBe('cancelled');
  });

  it('câu đang dở đã có lượt chấm (follow-up) → 409 CANNOT_CANCEL_AFTER_ANSWER', async () => {
    const { client } = scriptedGemini(() =>
      gradingJson({ next: 'follow_up', followUp: 'Khi nào không nên đánh index?' })
    );
    const { sessionId, sqs } = await newSession();
    await submitAnswer(deps(client), USER, sessionId, { sessionQuestionId: sqs[0].id, answerText: ANSWER });
    await expectApiError(cancelSession(deps(), USER, sessionId), 409, 'CANNOT_CANCEL_AFTER_ANSWER');
    expect(sessionRow(sessionId).status).toBe('in_progress');
  });
});

describe('POST /skip-followup (AC-17, AC-18)', () => {
  it('lượt gần nhất không lỗi → 409 NO_FAILED_TURN', async () => {
    const { sessionId, sqs } = await newSession();
    await expectApiError(
      skipFollowup(deps(), USER, sessionId, { sessionQuestionId: sqs[0].id }),
      409,
      'NO_FAILED_TURN'
    );
  });

  it('lượt lỗi LLM → câu thành ungraded, giữ bài làm, sang câu tiếp', async () => {
    const { client } = scriptedGemini(() => new Error('boom'));
    const { sessionId, sqs } = await newSession();
    await expect(
      submitAnswer(deps(client), USER, sessionId, { sessionQuestionId: sqs[0].id, answerText: ANSWER })
    ).rejects.toBeInstanceOf(ApiError);

    const res = await skipFollowup(deps(), USER, sessionId, { sessionQuestionId: sqs[0].id });
    expect(res.outcome).toBe('next_question');
    expect(sqStatus(sqs[0].id)).toBe('ungraded');
    expect(sqStatus(sqs[1].id)).toBe('in_progress');
    expect(repo.turns.find((t) => t.session_question_id === sqs[0].id)?.user_answer).toBe(ANSWER);
  });
});

describe('POST /finish early_exit (AC-16)', () => {
  it('câu đang dở có lượt chấm → answered theo lượt gần nhất, câu sau skipped, không gọi thêm Gemini', async () => {
    let call = 0;
    const { client, generateContent } = scriptedGemini(() => {
      call += 1;
      return call === 1
        ? gradingJson({ scores: [4, 4, 4] })
        : gradingJson({ next: 'follow_up', followUp: 'Hãy nêu nhược điểm của index?', scores: [2, 2, 2] });
    });
    const { sessionId, sqs } = await newSession();
    await submitAnswer(deps(client), USER, sessionId, { sessionQuestionId: sqs[0].id, answerText: ANSWER });
    await submitAnswer(deps(client), USER, sessionId, { sessionQuestionId: sqs[1].id, answerText: ANSWER });
    const callsBefore = generateContent.mock.calls.length;

    const report = await finishSession(deps(client), USER, sessionId, { mode: 'early_exit' });

    expect(generateContent.mock.calls.length).toBe(callsBefore);
    expect(report.status).toBe('ended_early');
    expect(report.answeredCount).toBe(2);
    // (4.0 + 2.0) / 3 câu
    expect(report.totalScore).toBe(2);
    expect(sqStatus(sqs[1].id)).toBe('answered');
    expect(sqStatus(sqs[2].id)).toBe('skipped');
    expect(repo.sessionQuestions.find((q) => q.id === sqs[2].id)?.final_score).toBe(0);
    expect(repo.evidence.filter((e) => e.sessionQuestionId === sqs[1].id)).toHaveLength(3);
    expect(repo.turnGradings.filter((g) => g.sessionQuestionId === sqs[1].id && g.isFinalForQuestion)).toHaveLength(1);
    expect(sessionRow(sessionId).finish_mode).toBe('early_exit');
  });

  it('M = 0 → 409 CANNOT_FINISH_EMPTY', async () => {
    const { sessionId } = await newSession();
    await expectApiError(finishSession(deps(), USER, sessionId, { mode: 'early_exit' }), 409, 'CANNOT_FINISH_EMPTY');
  });

  it('complete khi còn câu chưa xong → 409 INVALID_SESSION_STATE', async () => {
    const { client } = scriptedGemini(() => gradingJson({}));
    const { sessionId, sqs } = await newSession();
    await submitAnswer(deps(client), USER, sessionId, { sessionQuestionId: sqs[0].id, answerText: ANSWER });
    await expectApiError(finishSession(deps(), USER, sessionId, { mode: 'complete' }), 409, 'INVALID_SESSION_STATE');
  });
});

describe('Chấm bù & phục hồi — Review Focus #5 (AC-18, AC-19)', () => {
  it('câu 1 chấm bù xong, câu 2 lỗi → grading_failed; recover_failed chỉ gọi Gemini 1 lần cho câu 2', async () => {
    const { sessionId, sqs } = await newSession();
    const prompt = (sq: SessionQuestionRow) => sq.promptText;

    // Câu 1 & 2: lỗi LLM khi trả lời → bỏ qua follow-up (ungraded). Câu 3: chấm thành công.
    let phase: 'answer' | 'finish' | 'recover' = 'answer';
    const { client, generateContent } = scriptedGemini((contents) => {
      const isQ1 = contents.includes(prompt(sqs[0]));
      const isQ2 = contents.includes(prompt(sqs[1]));
      if (phase === 'answer') return isQ1 || isQ2 ? new Error('boom') : gradingJson({ scores: [5, 5, 5] });
      if (phase === 'finish') return isQ2 ? new Error('boom') : gradingJson({ scores: [3, 3, 3] });
      return gradingJson({ scores: [4, 4, 4] });
    });

    for (const sq of sqs.slice(0, 2)) {
      await expect(
        submitAnswer(deps(client), USER, sessionId, { sessionQuestionId: sq.id, answerText: ANSWER })
      ).rejects.toBeInstanceOf(ApiError);
      await skipFollowup(deps(), USER, sessionId, { sessionQuestionId: sq.id });
    }
    await submitAnswer(deps(client), USER, sessionId, { sessionQuestionId: sqs[2].id, answerText: ANSWER });

    phase = 'finish';
    generateContent.mockClear();
    const failed = await finishSession(deps(client), USER, sessionId, { mode: 'complete' });
    expect(failed.status).toBe('grading_failed');
    expect(failed.totalScore).toBeNull();
    // Chỉ gọi cho 2 câu ungraded, không gọi lại câu 3 đã chấm.
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(sqStatus(sqs[0].id)).toBe('answered');
    expect(sqStatus(sqs[1].id)).toBe('ungraded');
    expect(repo.turnGradings.filter((g) => g.sessionQuestionId === sqs[0].id && g.isFinalForQuestion)).toHaveLength(1);
    expect(sessionRow(sessionId).finish_mode).toBe('complete');
    expect(sessionRow(sessionId).total_score).toBeNull();
    expect(repo.turns.filter((t) => t.session_id === sessionId)).toHaveLength(3);

    phase = 'recover';
    generateContent.mockClear();
    const recovered = await regradeSession(deps(client), USER, sessionId, { reason: 'recover_failed' });
    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(String(generateContent.mock.calls[0][0].contents)).toContain(prompt(sqs[1]));
    expect(recovered.status).toBe('completed');
    // (3.0 + 4.0 + 5.0) / 3
    expect(recovered.totalScore).toBe(4);
    expect(recovered.answeredCount).toBe(3);
  });

  it('recover_failed khi buổi không ở grading_failed → 409 INVALID_SESSION_STATE', async () => {
    const { sessionId } = await newSession();
    await expectApiError(
      regradeSession(deps(), USER, sessionId, { reason: 'recover_failed' }),
      409,
      'INVALID_SESSION_STATE'
    );
  });
});

describe('Chấm lại thủ công low_citation_manual (AC-23, AC-24)', () => {
  /** Câu 1 trích dẫn hợp lệ, câu 2–3 trích dẫn sai → tỷ lệ hợp lệ 3/9 < 70%. */
  async function lowCitationReport() {
    const { sessionId, sqs } = await newSession();
    const answerGemini = scriptedGemini((contents) =>
      gradingJson({ quotes: contents.includes(sqs[0].promptText) ? 'good' : 'bad' })
    );
    for (const sq of sqs) {
      await submitAnswer(deps(answerGemini.client), USER, sessionId, { sessionQuestionId: sq.id, answerText: ANSWER });
    }
    const report = await finishSession(deps(), USER, sessionId, { mode: 'complete' });
    return { sessionId, sqs, report };
  }

  it('chỉ gọi Gemini cho câu có tiêu chí unverified, cập nhật trích dẫn, lần 2 → 409', async () => {
    const { sessionId, sqs, report } = await lowCitationReport();
    expect(report.validCitationRatio).toBeLessThan(0.7);

    const { client, generateContent } = scriptedGemini(() => gradingJson({ scores: [5, 4, 4] }));
    const res = await regradeSession(deps(client), USER, sessionId, { reason: 'low_citation_manual' });

    expect(generateContent).toHaveBeenCalledTimes(2);
    const prompts = generateContent.mock.calls.map((c) => String(c[0].contents));
    expect(prompts.some((p) => p.includes(sqs[0].promptText))).toBe(false);
    expect(res.manualRegradeCount).toBe(1);
    expect(res.validCitationRatio).toBe(1);
    expect(sessionRow(sessionId).manual_regrade_count).toBe(1);
    expect(repo.evidence.filter((e) => e.sessionQuestionId === sqs[1].id)).toHaveLength(3);
    expect(repo.turnGradings.filter((g) => g.sessionQuestionId === sqs[1].id && g.isFinalForQuestion)).toHaveLength(1);

    await expectApiError(
      regradeSession(deps(client), USER, sessionId, { reason: 'low_citation_manual' }),
      409,
      'REGRADE_LIMIT_REACHED'
    );
  });

  it('lỗi toàn bộ → 502 và không tiêu tốn manual_regrade_count', async () => {
    const { sessionId } = await lowCitationReport();
    const { client } = scriptedGemini(() => new Error('boom'));
    await expectApiError(
      regradeSession(deps(client), USER, sessionId, { reason: 'low_citation_manual' }),
      502,
      'AI_GRADING_FAILED'
    );
    expect(sessionRow(sessionId).manual_regrade_count).toBe(0);
  });

  it('tỷ lệ hợp lệ ≥ 70% → 409 CITATION_RATIO_ABOVE_THRESHOLD', async () => {
    const { client } = scriptedGemini(() => gradingJson({}));
    const { sessionId, sqs } = await newSession();
    for (const sq of sqs) {
      await submitAnswer(deps(client), USER, sessionId, { sessionQuestionId: sq.id, answerText: ANSWER });
    }
    await finishSession(deps(), USER, sessionId, { mode: 'complete' });
    await expectApiError(
      regradeSession(deps(client), USER, sessionId, { reason: 'low_citation_manual' }),
      409,
      'CITATION_RATIO_ABOVE_THRESHOLD'
    );
  });
});
