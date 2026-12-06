import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createSession, getSessionView, submitAnswer } from '../../api/_lib/sessionService';
import { startQuestion, submitTimedAnswer } from '../../api/_lib/timedAnswerService';
import { MAX_AUDIO_BYTES } from '../../api/_lib/audioTranscribe';
import { ApiError } from '../../api/_lib/http';
import type { GeminiClientLike } from '../../api/_lib/gemini';
import { MemoryRepo } from './helpers/memoryRepo';

function makeRepo(): MemoryRepo {
  const repo = new MemoryRepo();
  repo.addQuestions('frontend', 'intern', 5);
  repo.addQuestions('backend', 'intern', 5);
  return repo;
}

function makeGeminiMock(opts: {
  transcript?: string;
  gradingShouldFail?: boolean;
  onCall?: () => void;
}): GeminiClientLike {
  return {
    models: {
      async generateContent(params) {
        opts.onCall?.();
        const isTranscription = Array.isArray(params.contents);
        if (isTranscription) {
          return { text: JSON.stringify({ transcript: opts.transcript ?? '' }) };
        }
        if (opts.gradingShouldFail) {
          throw Object.assign(new Error('Service Unavailable'), { status: 503 });
        }
        const quote = (opts.transcript ?? 'câu trả lời mẫu kỹ thuật').slice(0, 28);
        return {
          text: JSON.stringify({
            scores: { accuracy: 4, structure: 4, examples: 3 },
            feedback: {
              accuracy: 'Giải thích đúng khái niệm chính.',
              structure: 'Bố cục rõ ràng theo từng ý.',
              examples: 'Có ví dụ thực tế minh họa.',
            },
            evidence_quotes: [
              { criterion: 'accuracy', quote, comment: 'Đúng khái niệm.', missing_content: false },
              { criterion: 'structure', quote, comment: 'Trình bày mạch lạc.', missing_content: false },
              { criterion: 'examples', quote, comment: 'Có ví dụ.', missing_content: false },
            ],
            is_off_topic: false,
            next_action: 'follow_up', // V3 MUST ignore follow_up and advance!
            follow_up_question: 'Should never be returned in V3!',
          }),
        };
      },
    },
  };
}

describe('V3 Timed Audio Interview API (Issue #76 / AC-V3-04, 05, 09, 10)', () => {
  it('createSession sets answerSeconds & flowVersion=v3; startQuestion is idempotent and computes remainingSeconds', async () => {
    const repo = makeRepo();
    let clock = Date.parse('2026-12-06T10:00:00.000Z');
    const deps = { repo, now: () => clock };

    const created = await createSession(deps, 'user-1', {
      role: 'frontend',
      level: 'intern',
      mode: 'exam',
      language: 'vi',
      targetQuestionCount: 3,
      answerSeconds: 45,
    });
    expect(created.answerSeconds).toBe(45);
    expect(created.flowVersion).toBe('v3');

    const sqId = created.currentQuestion.sessionQuestionId;
    const firstStart = await startQuestion(deps, 'user-1', created.sessionId, sqId);
    expect(firstStart.questionStartedAt).toBe('2026-12-06T10:00:00.000Z');
    expect(firstStart.remainingSeconds).toBe(45);

    // Advance 15s and call startQuestion again -> MUST NOT reset questionStartedAt
    clock += 15_000;
    const secondStart = await startQuestion(deps, 'user-1', created.sessionId, sqId);
    expect(secondStart.questionStartedAt).toBe('2026-12-06T10:00:00.000Z');
    expect(secondStart.remainingSeconds).toBe(30);

    const view = await getSessionView(deps, 'user-1', created.sessionId);
    expect(view.session.answerSeconds).toBe(45);
    expect(view.session.flowVersion).toBe('v3');
    expect(view.questions[0]?.remainingSeconds).toBe(30);
  });

  it('submits audio on time in Exam mode -> transcribes, saves voice turn, grades with 0 follow-ups, leaks NO scores/solution', async () => {
    const repo = makeRepo();
    let clock = Date.parse('2026-12-06T10:00:00.000Z');
    const transcript =
      'Em trình bày về closure trong JavaScript giúp hàm con ghi nhớ biến từ lexical scope bên ngoài như ví dụ bộ đếm counter.';
    const gemini = makeGeminiMock({ transcript });
    const deps = { repo, gemini, now: () => clock };

    const created = await createSession(deps, 'user-1', {
      role: 'frontend',
      level: 'intern',
      mode: 'exam',
      language: 'vi',
      targetQuestionCount: 3,
      answerSeconds: 60,
    });
    const sqId = created.currentQuestion.sessionQuestionId;
    await startQuestion(deps, 'user-1', created.sessionId, sqId);

    clock += 20_000;
    const attemptId = randomUUID();
    const res = await submitTimedAnswer(deps, 'user-1', created.sessionId, {
      sessionQuestionId: sqId,
      audioBase64: Buffer.from('fake-opus-bytes').toString('base64'),
      mimeType: 'audio/webm;codecs=opus',
      clientAttemptId: attemptId,
    });

    expect(res.outcome).toBe('next_question');
    expect(res.gradingDeferred).toBeUndefined();
    expect(res.answerSource).toBe('voice');
    expect(res.transcript).toBe(transcript);
    expect(res.turnId).toBe(attemptId);
    expect(res.nextQuestion?.orderIndex).toBe(2);
    // Strict exam isolation: NO scores, NO feedback, NO solution, NO follow-up!
    const serialized = JSON.stringify(res);
    expect(serialized).not.toMatch(/practiceSolution|practiceFeedback|scores|keyPoints|sampleAnswer|followUpQuestion/);

    // Verify turn persisted with answer_source = 'voice'
    const turns = await repo.listTurns(created.sessionId);
    expect(turns).toHaveLength(1);
    expect(turns[0]?.answerSource).toBe('voice');
    expect(turns[0]?.userAnswer).toBe(transcript);

    // Retry with same clientAttemptId -> idempotent, no duplicate turn
    const retryRes = await submitTimedAnswer(deps, 'user-1', created.sessionId, {
      sessionQuestionId: sqId,
      audioBase64: Buffer.from('fake-opus-bytes').toString('base64'),
      mimeType: 'audio/webm;codecs=opus',
      clientAttemptId: attemptId,
    });
    expect(retryRes.turnId).toBe(attemptId);
    expect(await repo.listTurns(created.sessionId)).toHaveLength(1);
  });

  it('rejects late submission (> limit + 10s) in Exam mode with 409 and marks question skipped', async () => {
    const repo = makeRepo();
    let clock = Date.parse('2026-12-06T10:00:00.000Z');
    const deps = { repo, gemini: makeGeminiMock({ transcript: 'Đủ dài hơn 10 ký tự rất nhiều' }), now: () => clock };

    const created = await createSession(deps, 'user-1', {
      role: 'backend',
      level: 'intern',
      mode: 'exam',
      targetQuestionCount: 3,
      answerSeconds: 30,
    });
    const sqId = created.currentQuestion.sessionQuestionId;
    await startQuestion(deps, 'user-1', created.sessionId, sqId);

    // 41 seconds elapsed (> 30s + 10s grace)
    clock += 41_000;
    await expect(
      submitTimedAnswer(deps, 'user-1', created.sessionId, {
        sessionQuestionId: sqId,
        answerText: 'Câu trả lời nộp quá hạn hơn 10 giây biên độ trễ.',
      })
    ).rejects.toMatchObject({ status: 409, code: 'ANSWER_SUBMISSION_LATE' });

    const qs = await repo.listSessionQuestions(created.sessionId);
    expect(qs[0]?.status).toBe('skipped');
    expect(qs[1]?.status).toBe('in_progress');
  });

  it('marks question skipped (0 grading calls) when transcript is empty or < 10 chars (AC-V3-05)', async () => {
    const repo = makeRepo();
    let geminiCalls = 0;
    const gemini = makeGeminiMock({ transcript: 'ừm à', onCall: () => (geminiCalls += 1) });
    const deps = { repo, gemini };

    const created = await createSession(deps, 'user-1', {
      role: 'backend',
      level: 'intern',
      mode: 'practice',
      targetQuestionCount: 3,
      answerSeconds: 60,
    });
    const sqId = created.currentQuestion.sessionQuestionId;
    await startQuestion(deps, 'user-1', created.sessionId, sqId);

    const res = await submitTimedAnswer(deps, 'user-1', created.sessionId, {
      sessionQuestionId: sqId,
      audioBase64: Buffer.from('short-silence').toString('base64'),
      mimeType: 'audio/webm',
    });

    expect(res.outcome).toBe('skipped_short');
    // Only 1 Gemini call (transcription), 0 grading calls!
    expect(geminiCalls).toBe(1);
    expect(res.practiceSolution).toBeDefined();
    const qs = await repo.listSessionQuestions(created.sessionId);
    expect(qs[0]?.status).toBe('skipped');
  });

  it('keeps transcript safe and marks question ungraded when grading fails after transcription', async () => {
    const repo = makeRepo();
    const transcript = 'Bản chép lời hợp lệ dài hơn 10 ký tự phải được lưu lại an toàn khi chấm điểm gặp lỗi.';
    const gemini = makeGeminiMock({ transcript, gradingShouldFail: true });
    const deps = { repo, gemini };

    const created = await createSession(deps, 'user-1', {
      role: 'backend',
      level: 'intern',
      mode: 'exam',
      targetQuestionCount: 3,
      answerSeconds: 60,
    });
    const sqId = created.currentQuestion.sessionQuestionId;
    await startQuestion(deps, 'user-1', created.sessionId, sqId);

    const res = await submitTimedAnswer(deps, 'user-1', created.sessionId, {
      sessionQuestionId: sqId,
      audioBase64: Buffer.from('voice-payload').toString('base64'),
      mimeType: 'audio/webm',
    });

    expect(res.outcome).toBe('next_question');
    expect(res.gradingDeferred).toBe(true);
    const turns = await repo.listTurns(created.sessionId);
    expect(turns).toHaveLength(1);
    expect(turns[0]?.userAnswer).toBe(transcript);
    expect(turns[0]?.gradingStatus).toBe('failed');
    const qs = await repo.listSessionQuestions(created.sessionId);
    expect(qs[0]?.status).toBe('ungraded');
    expect(qs[1]?.status).toBe('in_progress');
  });

  it('rejects wrong owner (404) and audio larger than 3 MB (413)', async () => {
    const repo = makeRepo();
    const deps = { repo, gemini: makeGeminiMock({ transcript: 'ok' }) };

    const created = await createSession(deps, 'user-1', {
      role: 'backend',
      level: 'intern',
      mode: 'exam',
      targetQuestionCount: 3,
      answerSeconds: 60,
      flowVersion: 'v3',
    });
    const sqId = created.currentQuestion.sessionQuestionId;

    // Exam timer bypass guards (Must Fix #4):
    // 1) Cannot submit via /answer-audio before calling /start-question
    await expect(
      submitTimedAnswer(deps, 'user-1', created.sessionId, {
        sessionQuestionId: sqId,
        answerText: 'Cố nộp câu trả lời khi chưa bấm bắt đầu tính giờ.',
      })
    ).rejects.toMatchObject({ status: 409, code: 'QUESTION_NOT_STARTED' });

    // 2) Cannot bypass V3 Exam timer via legacy POST /answer
    await expect(
      submitAnswer(deps, 'user-1', created.sessionId, {
        sessionQuestionId: sqId,
        answerText: 'Cố nộp câu trả lời qua API cũ để né đồng hồ thi thật.',
      })
    ).rejects.toMatchObject({ status: 409, code: 'USE_TIMED_ANSWER_ENDPOINT' });

    await startQuestion(deps, 'user-1', created.sessionId, sqId);

    await expect(
      submitTimedAnswer(deps, 'user-2', created.sessionId, {
        sessionQuestionId: sqId,
        answerText: 'Người dùng khác cố nộp câu trả lời trái phép.',
      })
    ).rejects.toBeInstanceOf(ApiError);

    const oversized = Buffer.alloc(MAX_AUDIO_BYTES + 16, 1).toString('base64');
    await expect(
      submitTimedAnswer(deps, 'user-1', created.sessionId, {
        sessionQuestionId: sqId,
        audioBase64: oversized,
        mimeType: 'audio/webm',
      })
    ).rejects.toMatchObject({ status: 413, code: 'AUDIO_TOO_LARGE' });
  });
});
