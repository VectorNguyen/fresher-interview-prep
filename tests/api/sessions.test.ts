import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GeminiClientLike } from '../../api/_lib/gemini';
import { ApiError } from '../../api/_lib/http';
import {
  createSession,
  finishSession,
  getSessionView,
  pickQuestionIds,
  submitAnswer,
  type ServiceDeps,
} from '../../api/_lib/sessionService';
import { MemoryRepo } from './helpers/memoryRepo';

const USER = 'user-a';
const OTHER = 'user-b';
// 2026-12-02 10:00 giờ VN
const NOW = Date.parse('2026-12-02T03:00:00.000Z');

const ANSWER =
  'Index B-Tree giúp tìm kiếm nhanh hơn. Đầu tiên là khái niệm, sau đó là nhược điểm. Ví dụ bảng users tìm theo email.';

function gradingJson(opts: {
  next?: 'follow_up' | 'next_question';
  followUp?: string | null;
  offTopic?: boolean;
  scores?: [number, number, number];
}) {
  const [a, s, e] = opts.scores ?? [4, 3, 3];
  return JSON.stringify({
    scores: { accuracy: a, structure: s, examples: e },
    feedback: { accuracy: 'Đúng cơ chế.', structure: 'Có trình tự.', examples: 'Có ví dụ thực tế.' },
    evidence_quotes: [
      { criterion: 'accuracy', quote: 'Index B-Tree giúp tìm kiếm nhanh hơn', comment: 'ok', missing_content: false },
      { criterion: 'structure', quote: 'Đầu tiên là khái niệm', comment: 'ok', missing_content: false },
      { criterion: 'examples', quote: 'Ví dụ bảng users tìm theo email', comment: 'ok', missing_content: false },
    ],
    is_off_topic: opts.offTopic ?? false,
    next_action: opts.next ?? 'next_question',
    follow_up_question: opts.followUp ?? null,
  });
}

function geminiReturning(...texts: string[]) {
  const generateContent = vi.fn();
  for (const t of texts) generateContent.mockResolvedValueOnce({ text: t });
  const client: GeminiClientLike = { models: { generateContent } };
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

beforeEach(() => {
  repo = new MemoryRepo();
  repo.addQuestions('backend', 'intern', 10);
});

describe('POST /api/sessions — createSession', () => {
  it('tạo phiên với N câu, câu 1 in_progress, không trả điểm/key_points', async () => {
    const res = await createSession(deps(), USER, { role: 'backend', level: 'intern', targetQuestionCount: 3 });
    expect(res.status).toBe('in_progress');
    expect(res.currentQuestion.orderIndex).toBe(1);
    const sqs = await repo.listSessionQuestions(res.sessionId);
    expect(sqs).toHaveLength(3);
    expect(sqs.map((q) => q.status)).toEqual(['in_progress', 'pending', 'pending']);
    expect(new Set(sqs.map((q) => q.questionId)).size).toBe(3);
    expect(JSON.stringify(res)).not.toMatch(/key_?points|score/i);
  });

  it('AC-06: đang có phiên in_progress → 409 ACTIVE_SESSION_EXISTS kèm activeSessionId', async () => {
    const s = repo.addSession({ user_id: USER, status: 'in_progress', started_at: new Date(NOW).toISOString() });
    const p = createSession(deps(), USER, { role: 'backend', level: 'intern', targetQuestionCount: 3 });
    await expectApiError(p, 409, 'ACTIVE_SESSION_EXISTS');
    await p.catch((e: ApiError) => expect(e.details).toEqual({ activeSessionId: s.id }));
  });

  it('AC-V2-02: không giới hạn số buổi mỗi ngày — tạo liên tiếp >= 5 buổi cùng ngày UTC+7 đều thành công (không 429)', async () => {
    const today = new Date(NOW).toISOString();
    repo.addSession({ user_id: USER, status: 'completed', started_at: today });
    repo.addSession({ user_id: USER, status: 'ended_early', started_at: today });
    repo.addSession({ user_id: USER, status: 'grading_failed', started_at: today });
    repo.addSession({ user_id: USER, status: 'completed', started_at: today });

    const fifth = await createSession(deps(), USER, {
      role: 'backend',
      level: 'intern',
      targetQuestionCount: 3,
      mode: 'exam',
      language: 'vi',
    });
    expect(fifth.sessionId).toBeTruthy();

    await repo.updateSession(fifth.sessionId, { status: 'completed' });
    const sixth = await createSession(deps(), USER, {
      role: 'backend',
      level: 'intern',
      targetQuestionCount: 3,
      mode: 'practice',
      language: 'en',
    });
    expect(sixth.sessionId).toBeTruthy();
  });

  it('AC-07: có buổi grading_failed nhưng không có in_progress → vẫn tạo được buổi mới', async () => {
    repo.addSession({ user_id: USER, status: 'grading_failed', started_at: new Date(NOW).toISOString() });
    const res = await createSession(deps(), USER, { role: 'backend', level: 'intern', targetQuestionCount: 5 });
    expect(res.targetQuestionCount).toBe(5);
  });

  it('AC-08: ưu tiên câu chưa từng gặp cùng vị trí–mức độ', async () => {
    const first = await createSession(deps(), USER, { role: 'backend', level: 'intern', targetQuestionCount: 7 });
    const seen = new Set((await repo.listSessionQuestions(first.sessionId)).map((q) => q.questionId));
    await repo.updateSession(first.sessionId, { status: 'completed' });
    const second = await createSession(deps(), USER, { role: 'backend', level: 'intern', targetQuestionCount: 3 });
    const picked = (await repo.listSessionQuestions(second.sessionId)).map((q) => q.questionId);
    expect(picked.every((id) => !seen.has(id))).toBe(true);
  });

  it('pickQuestionIds chỉ bổ sung câu đã gặp khi số câu chưa gặp < N', () => {
    const avail = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
    const picked = pickQuestionIds(avail, new Set(['a', 'b', 'c']), 3, () => 0.1);
    expect(picked[0]).toBe('d');
    expect(picked).toHaveLength(3);
  });

  it('ngân hàng không đủ câu → 409 NOT_ENOUGH_QUESTIONS', async () => {
    const p = createSession(deps(), USER, { role: 'frontend', level: 'fresher', targetQuestionCount: 3 });
    await expectApiError(p, 409, 'NOT_ENOUGH_QUESTIONS');
  });
});

describe('POST /api/sessions V2 — skill allocation & batch AI generator (T05)', () => {
  it('AC-V2-03/04: N=5 với 3 kỹ năng chuẩn [react, sql-db, git] → phân bổ 2+2+1, ưu tiên câu chưa gặp, 0 rò rỉ hint/keyPoints', async () => {
    repo.addSkillQuestions('react', 'fresher', 5);
    repo.addSkillQuestions('sql-db', 'fresher', 5);
    repo.addSkillQuestions('git', 'fresher', 5);

    const first = await createSession(deps(), USER, {
      role: 'fullstack',
      level: 'fresher',
      targetQuestionCount: 5,
      mode: 'practice',
      language: 'en',
      skills: [
        { type: 'curated', slug: 'react', label: 'React' },
        { type: 'curated', slug: 'sql-db', label: 'SQL & CSDL' },
        { type: 'curated', slug: 'git', label: 'Git' },
      ],
    });

    expect(first.mode).toBe('practice');
    expect(first.language).toBe('en');
    expect(first.selectedSkills).toEqual(['React', 'SQL & CSDL', 'Git']);
    expect(first.currentQuestion.source).toBe('curated');
    expect(first.currentQuestion.hintUsed).toBe(false);
    expect(first.currentQuestion.skillLabel).toBeTruthy();
    expect(first.currentQuestion.promptText).toContain('[EN]');
    expect(JSON.stringify(first)).not.toMatch(/key_?points|hint_vi|hint_en|hintText|sample_?answer/i);

    const sqs1 = await repo.listSessionQuestions(first.sessionId);
    expect(sqs1).toHaveLength(5);
    const counts = new Map<string, number>();
    for (const sq of sqs1) {
      counts.set(sq.skillLabel ?? '', (counts.get(sq.skillLabel ?? '') ?? 0) + 1);
    }
    expect(counts.get('React')).toBe(2);
    expect(counts.get('SQL & CSDL')).toBe(2);
    expect(counts.get('Git')).toBe(1);

    // Tạo buổi thứ 2 cùng kỹ năng → ưu tiên các câu chưa từng gặp
    const seenIds = new Set(sqs1.map((q) => q.questionId));
    await repo.updateSession(first.sessionId, { status: 'completed' });
    const second = await createSession(deps(), USER, {
      role: 'fullstack',
      level: 'fresher',
      targetQuestionCount: 5,
      mode: 'exam',
      language: 'vi',
      skills: [
        { type: 'curated', slug: 'react', label: 'React' },
        { type: 'curated', slug: 'sql-db', label: 'SQL & CSDL' },
        { type: 'curated', slug: 'git', label: 'Git' },
      ],
    });
    const sqs2 = await repo.listSessionQuestions(second.sessionId);
    expect(sqs2.every((q) => !seenIds.has(q.questionId))).toBe(true);
  });

  it('AC-V2-04 (RF #3): chọn 4 kỹ năng khi N=3 bị chặn 400', async () => {
    const p = createSession(deps(), USER, {
      role: 'fullstack',
      level: 'fresher',
      targetQuestionCount: 3,
      skills: [
        { type: 'curated', slug: 'javascript-typescript', label: 'JavaScript/TypeScript' },
        { type: 'curated', slug: 'react', label: 'React' },
        { type: 'curated', slug: 'nodejs-rest-api', label: 'Node.js/REST API' },
        { type: 'curated', slug: 'sql-db', label: 'SQL & CSDL' },
      ],
    });
    await expectApiError(p, 400, 'VALIDATION_ERROR');
  });

  it('AC-V2-05/14: kỹ năng tự gõ gọi Gemini đúng 1 batch, lưu source=ai_generated + is_active=false, buổi sau sinh mới', async () => {
    repo.addSkillQuestions('git', 'intern', 5);
    const makeBatch = (count: number, tag: string) =>
      JSON.stringify({
        questions: Array.from({ length: count }, (_, i) => ({
          skill_label: 'Flutter',
          prompt: `[${tag}] Explain Flutter widget tree vs element tree #${i + 1}?`,
          hint: 'Think about immutable Widget descriptions and mutable Element instances.',
          key_points: ['Widget is immutable configuration', 'Element manages lifecycle', 'RenderObject handles layout'],
          sample_answer: 'Flutter splits UI into immutable Widgets, lifecycle Elements, and layout RenderObjects.',
        })),
      });

    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({ text: makeBatch(2, 'run1') })
      .mockResolvedValueOnce({ text: makeBatch(7, 'run2') });
    const client: GeminiClientLike = { models: { generateContent } };

    // 1. Trộn kỹ năng chuẩn + tự gõ (N=3: Flutter=2, Git=1)
    const s1 = await createSession(deps(client), USER, {
      role: 'mobile',
      level: 'intern',
      targetQuestionCount: 3,
      mode: 'practice',
      language: 'en',
      skills: [
        { type: 'custom', label: 'Flutter' },
        { type: 'curated', slug: 'git', label: 'Git' },
      ],
    });
    expect(generateContent).toHaveBeenCalledTimes(1);
    const aiRows1 = repo.questions.filter((q) => q.source === 'ai_generated');
    expect(aiRows1).toHaveLength(2);
    expect(aiRows1.every((q) => q.createdBy === USER && q.isActive === false)).toBe(true);
    expect(JSON.stringify(s1)).not.toMatch(/key_?points|hintText|sample_?answer/i);

    // 2. 100% kỹ năng tự gõ (N=7) cho buổi mới → gọi Gemini batch mới, không tái sử dụng câu cũ
    await repo.updateSession(s1.sessionId, { status: 'completed' });
    const s2 = await createSession(deps(client), USER, {
      role: 'mobile',
      level: 'intern',
      targetQuestionCount: 7,
      mode: 'exam',
      language: 'en',
      skills: [{ type: 'custom', label: 'Flutter' }],
    });
    expect(generateContent).toHaveBeenCalledTimes(2);
    const sqs2 = await repo.listSessionQuestions(s2.sessionId);
    expect(sqs2).toHaveLength(7);
    const oldIds = new Set(aiRows1.map((q) => q.id));
    expect(sqs2.every((sq) => !oldIds.has(sq.questionId))).toBe(true);
  });

  it('AC-06 V2: đang có buổi practice in_progress cũng chặn tạo buổi exam mới với 409', async () => {
    const active = repo.addSession({
      user_id: USER,
      status: 'in_progress',
      mode: 'practice',
      started_at: new Date(NOW).toISOString(),
    });
    const p = createSession(deps(), USER, {
      role: 'devops',
      level: 'fresher',
      targetQuestionCount: 3,
      mode: 'exam',
      language: 'vi',
    });
    await expectApiError(p, 409, 'ACTIVE_SESSION_EXISTS');
    await p.catch((e: ApiError) => expect(e.details).toEqual({ activeSessionId: active.id }));
  });
});

describe('GET /api/sessions/:id — getSessionView', () => {
  it('phiên của người khác → 404 (không lộ sự tồn tại)', async () => {
    const res = await createSession(deps(), OTHER, { role: 'backend', level: 'intern', targetQuestionCount: 3 });
    await expectApiError(getSessionView(deps(), USER, res.sessionId), 404, 'SESSION_NOT_FOUND');
  });

  it('AC-13: tải lại phiên trả câu hỏi + lượt đã lưu, không có điểm, câu pending không lộ đề', async () => {
    const res = await createSession(deps(), USER, { role: 'backend', level: 'intern', targetQuestionCount: 3 });
    const { client } = geminiReturning(gradingJson({ next: 'follow_up', followUp: 'Vậy index có nhược điểm gì?' }));
    await submitAnswer(deps(client), USER, res.sessionId, {
      sessionQuestionId: res.currentQuestion.sessionQuestionId,
      answerText: ANSWER,
    });
    const view = await getSessionView(deps(), USER, res.sessionId);
    expect(view.questions[0].turns).toHaveLength(1);
    expect(view.questions[0].turns[0].userAnswer).toBe(ANSWER);
    expect(view.questions[0].turns[0].aiFollowUpQuestion).toBe('Vậy index có nhược điểm gì?');
    expect(view.questions[1].promptText).toBeNull();
    expect(JSON.stringify(view)).not.toMatch(/score|feedback|key_?points|Ý chính/i);
  });
});

describe('POST /api/sessions/:id/answer — submitAnswer', () => {
  async function start(n: 3 | 5 | 7 = 3) {
    return createSession(deps(), USER, { role: 'backend', level: 'intern', targetQuestionCount: n });
  }

  it('AC-09: < 10 ký tự sau trim → 400 ANSWER_TOO_SHORT, không gọi Gemini, không lưu lượt', async () => {
    const s = await start();
    const { client, generateContent } = geminiReturning();
    const p = submitAnswer(deps(client), USER, s.sessionId, {
      sessionQuestionId: s.currentQuestion.sessionQuestionId,
      answerText: '   ngắn     ',
    });
    await expectApiError(p, 400, 'ANSWER_TOO_SHORT');
    expect(generateContent).not.toHaveBeenCalled();
    expect(repo.turns).toHaveLength(0);
  });

  it('AC-10/AC-17: lưu lượt trước khi gọi Gemini, gọi đúng 1 lần, response không chứa điểm', async () => {
    const s = await start();
    const { client, generateContent } = geminiReturning(gradingJson({}));
    const res = await submitAnswer(deps(client), USER, s.sessionId, {
      sessionQuestionId: s.currentQuestion.sessionQuestionId,
      answerText: ANSWER,
    });
    expect(repo.log.indexOf('insertTurn')).toBeLessThan(repo.log.indexOf('getKeyPoints'));
    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(res.outcome).toBe('next_question');
    expect(JSON.stringify(res)).not.toMatch(/score|feedback|evidence/i);
    // Chấm lưu kèm model_version / prompt_version, chốt câu
    expect(repo.turnGradings).toHaveLength(1);
    expect(repo.turnGradings[0].isFinalForQuestion).toBe(true);
    expect(repo.turnGradings[0].promptVersion).toBeTruthy();
    expect(repo.turnGradings[0].modelVersion).toBeTruthy();
    expect(repo.evidence.filter((e) => e.citationStatus === 'verified')).toHaveLength(3);
  });

  it('AC-11: tối đa 2 follow-up, lượt thứ 3 bắt buộc chốt câu dù AI muốn hỏi tiếp', async () => {
    const s = await start();
    const sqId = s.currentQuestion.sessionQuestionId;
    const fu = gradingJson({ next: 'follow_up', followUp: 'Bạn giải thích thêm về chi phí ghi?' });
    const { client } = geminiReturning(fu, fu, fu);
    const r1 = await submitAnswer(deps(client), USER, s.sessionId, { sessionQuestionId: sqId, answerText: ANSWER });
    const r2 = await submitAnswer(deps(client), USER, s.sessionId, { sessionQuestionId: sqId, answerText: ANSWER });
    const r3 = await submitAnswer(deps(client), USER, s.sessionId, { sessionQuestionId: sqId, answerText: ANSWER });
    expect([r1.outcome, r2.outcome, r3.outcome]).toEqual(['follow_up', 'follow_up', 'next_question']);
    expect(r2.followupCount).toBe(2);
    expect(repo.turns.filter((t) => t.session_question_id === sqId).map((t) => t.prompt_type)).toEqual([
      'main',
      'follow_up',
      'follow_up',
    ]);
  });

  it('AC-12: lạc đề → nhắc đúng 1 lần, lạc đề lần 2 → chốt câu', async () => {
    const s = await start();
    const sqId = s.currentQuestion.sessionQuestionId;
    const off = gradingJson({ offTopic: true, next: 'follow_up', followUp: 'Bạn quay lại trọng tâm câu hỏi nhé?', scores: [0, 1, 0] });
    const { client } = geminiReturning(off, off);
    const r1 = await submitAnswer(deps(client), USER, s.sessionId, { sessionQuestionId: sqId, answerText: ANSWER });
    const r2 = await submitAnswer(deps(client), USER, s.sessionId, { sessionQuestionId: sqId, answerText: ANSWER });
    expect(r1.outcome).toBe('follow_up');
    expect(r2.outcome).toBe('next_question');
  });

  it('Gemini lỗi/timeout → lượt vẫn lưu với failed, trả lỗi kèm turnId; thử lại bằng retryTurnId không tạo lượt trùng', async () => {
    const s = await start();
    const sqId = s.currentQuestion.sessionQuestionId;
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('Service Unavailable'), { status: 503 }))
      .mockRejectedValueOnce(Object.assign(new Error('Service Unavailable'), { status: 503 }))
      .mockResolvedValueOnce({ text: gradingJson({}) });
    const client: GeminiClientLike = { models: { generateContent } };
    const d = { ...deps(client) };

    const p = submitAnswer(d, USER, s.sessionId, { sessionQuestionId: sqId, answerText: ANSWER });
    await expect(p).rejects.toBeInstanceOf(ApiError);
    const err = (await p.catch((e) => e)) as ApiError;
    expect([502, 504]).toContain(err.status);
    const turnId = (err.details as { turnId: string }).turnId;
    expect(repo.turns).toHaveLength(1);
    expect(repo.turns[0].grading_status).toBe('failed');
    expect(generateContent.mock.calls.length).toBeLessThanOrEqual(2);

    // Gửi lượt mới khi lượt trước failed → 409 (phải Thử lại hoặc bỏ qua follow-up)
    await expectApiError(
      submitAnswer(d, USER, s.sessionId, { sessionQuestionId: sqId, answerText: ANSWER }),
      409,
      'PENDING_TURN_EXISTS'
    );

    const ok = await submitAnswer(d, USER, s.sessionId, { sessionQuestionId: sqId, answerText: '', retryTurnId: turnId });
    expect(ok.turnId).toBe(turnId);
    expect(repo.turns).toHaveLength(1);
    expect(repo.turns[0].grading_status).toBe('graded');

    await expectApiError(
      submitAnswer(d, USER, s.sessionId, { sessionQuestionId: sqId, answerText: '', retryTurnId: turnId }),
      409,
      'INVALID_SESSION_STATE'
    );
  });

  it('Gemini luôn chậm → kết thúc trước deadline 52s, ≤ 2 lần gọi, 504 kèm turnId', async () => {
    const s = await start();
    let clock = NOW;
    const generateContent = vi.fn().mockImplementation(async () => {
      clock += 25_000;
      throw Object.assign(new Error('Request timed out'), { name: 'AbortError' });
    });
    const d: ServiceDeps = { repo, gemini: { models: { generateContent } }, now: () => clock };
    const err = (await submitAnswer(d, USER, s.sessionId, {
      sessionQuestionId: s.currentQuestion.sessionQuestionId,
      answerText: ANSWER,
    }).catch((e) => e)) as ApiError;
    expect(err.status).toBe(504);
    expect(err.code).toBe('AI_TIMEOUT');
    expect((err.details as { turnId: string }).turnId).toBe(repo.turns[0].id);
    expect(generateContent.mock.calls.length).toBeLessThanOrEqual(2);
    expect(clock - NOW).toBeLessThanOrEqual(52_000);
    expect(repo.turns[0].grading_status).toBe('failed');
  });

  it('phiên của người khác → 404; câu không thuộc phiên → 404', async () => {
    const s = await start();
    await expectApiError(
      submitAnswer(deps(), OTHER, s.sessionId, { sessionQuestionId: s.currentQuestion.sessionQuestionId, answerText: ANSWER }),
      404,
      'SESSION_NOT_FOUND'
    );
    await expectApiError(
      submitAnswer(deps(), USER, s.sessionId, { sessionQuestionId: '00000000-0000-4000-8000-000000000000', answerText: ANSWER }),
      404,
      'QUESTION_NOT_FOUND'
    );
  });
});

describe('POST /api/sessions/:id/finish — finishSession', () => {
  it('AC-20: tổng hợp 50/25/25 chia N, không gọi lại Gemini, chỉ ghi điểm sau khi completed', async () => {
    const s = await createSession(deps(), USER, { role: 'backend', level: 'intern', targetQuestionCount: 3 });
    const { client, generateContent } = geminiReturning(
      gradingJson({ scores: [4, 4, 4] }),
      gradingJson({ scores: [2, 2, 2] }),
      gradingJson({ scores: [5, 3, 3] })
    );
    let res = await submitAnswer(deps(client), USER, s.sessionId, {
      sessionQuestionId: s.currentQuestion.sessionQuestionId,
      answerText: ANSWER,
    });
    while (res.outcome === 'next_question') {
      res = await submitAnswer(deps(client), USER, s.sessionId, {
        sessionQuestionId: res.nextQuestion.sessionQuestionId,
        answerText: ANSWER,
      });
    }
    expect(res.outcome).toBe('ready_to_finish');
    // Trong buổi: chưa có điểm nào trên session_questions / interview_sessions
    expect(repo.sessionQuestions.every((q) => q.final_score === null)).toBe(true);
    const callsBefore = generateContent.mock.calls.length;

    const summary = await finishSession(deps(client), USER, s.sessionId, { mode: 'complete' });
    expect(generateContent.mock.calls.length).toBe(callsBefore);
    // q1 = 4.0, q2 = 2.0, q3 = 0.5*5 + 0.25*3 + 0.25*3 = 4.0 → (4+2+4)/3 = 3.3
    expect(summary.status).toBe('completed');
    expect(summary.totalScore).toBe(3.3);
    expect(summary.answeredCount).toBe(3);
    expect(summary.validCitationRatio).toBe(1);
    expect(repo.sessions.find((x) => x.id === s.sessionId)?.status).toBe('completed');
    expect(repo.sessionQuestions.map((q) => q.final_score)).toEqual([4, 2, 4]);
  });

  it('còn câu chưa xong → 409; người khác → 404; early_exit khi M = 0 → 409', async () => {
    const s = await createSession(deps(), USER, { role: 'backend', level: 'intern', targetQuestionCount: 3 });
    await expectApiError(finishSession(deps(), USER, s.sessionId, { mode: 'complete' }), 409, 'INVALID_SESSION_STATE');
    await expectApiError(finishSession(deps(), OTHER, s.sessionId, { mode: 'complete' }), 404, 'SESSION_NOT_FOUND');
    await expectApiError(finishSession(deps(), USER, s.sessionId, { mode: 'early_exit' }), 409, 'CANNOT_FINISH_EMPTY');
  });
});
