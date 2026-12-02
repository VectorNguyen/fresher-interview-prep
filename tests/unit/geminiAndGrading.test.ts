import { describe, expect, it, vi } from 'vitest';
import { requireAuth } from '../../api/_lib/auth';
import {
  AiServiceError,
  callGeminiStructured,
  type GeminiClientLike,
} from '../../api/_lib/gemini';
import { gradeTurnWithVerification } from '../../api/_lib/gradingService';
import { ApiError, extractSessionId } from '../../api/_lib/http';

const validJsonResponse = JSON.stringify({
  scores: { accuracy: 4, structure: 4, examples: 3 },
  feedback: {
    accuracy: 'Giải thích chính xác cơ chế B-Tree index.',
    structure: 'Trình bày mạch lạc theo từng ý.',
    examples: 'Ví dụ bảng users phù hợp thực tế.',
  },
  evidence_quotes: [
    {
      criterion: 'accuracy',
      quote: 'B-Tree index giúp tìm kiếm nhanh hơn',
      comment: 'Đúng cơ chế.',
      missing_content: false,
    },
    {
      criterion: 'structure',
      quote: 'Đầu tiên là khái niệm, sau đó là nhược điểm',
      comment: 'Có cấu trúc rõ ràng.',
      missing_content: false,
    },
    {
      criterion: 'examples',
      quote: 'ví dụ bảng users tìm theo email',
      comment: 'Có ví dụ cụ thể.',
      missing_content: false,
    },
  ],
  is_off_topic: false,
  next_action: 'next_question',
  follow_up_question: null,
});

describe('api/_lib/gemini & gradingService', () => {
  it('retries once when Gemini returns invalid Zod schema and succeeds on attempt 2', async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({ text: JSON.stringify({ scores: { accuracy: 10 } }) })
      .mockResolvedValueOnce({ text: validJsonResponse });

    const client: GeminiClientLike = { models: { generateContent } };
    const now = () => 1_000;

    const res = await callGeminiStructured({
      systemInstruction: 'sys',
      contents: 'content',
      perCallTimeoutMs: 25_000,
      deadlineMs: 53_000,
      maxCalls: 2,
      now,
      sleep: async () => {},
      client,
    });

    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(res.callsUsed).toBe(2);
    expect(res.result.scores.accuracy).toBe(4);
  });

  it('retries once on transient 429/503 error and stops early when remaining deadline < 6000ms', async () => {
    const rateLimitErr = Object.assign(new Error('Too Many Requests'), { status: 429 });
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce(rateLimitErr)
      .mockResolvedValueOnce({ text: validJsonResponse });

    const client: GeminiClientLike = { models: { generateContent } };

    const okRes = await callGeminiStructured({
      systemInstruction: 'sys',
      contents: 'content',
      perCallTimeoutMs: 25_000,
      deadlineMs: 53_000,
      maxCalls: 2,
      now: () => 1_000,
      sleep: async () => {},
      client,
    });
    expect(okRes.callsUsed).toBe(2);

    // Tight deadline: remaining < 6000ms -> throws AI_TIMEOUT without calling Gemini
    const generateContent2 = vi.fn();
    await expect(
      callGeminiStructured({
        systemInstruction: 'sys',
        contents: 'content',
        perCallTimeoutMs: 25_000,
        deadlineMs: 5_000,
        maxCalls: 2,
        now: () => 1_000,
        sleep: async () => {},
        client: { models: { generateContent: generateContent2 } },
      })
    ).rejects.toMatchObject({ code: 'AI_TIMEOUT', status: 504 });
    expect(generateContent2).not.toHaveBeenCalled();
  });

  it('retries citation verification at most once within total maxCalls=2 and marks unverified if still invalid or budget exhausted', async () => {
    const turns = [
      {
        id: 't-1',
        turnIndex: 1,
        promptType: 'main' as const,
        promptText: 'Giải thích Index trong SQL?',
        userAnswer:
          'Đầu tiên là khái niệm, sau đó là nhược điểm: B-Tree index giúp tìm kiếm nhanh hơn, ví dụ bảng users tìm theo email.',
      },
    ];

    const badCitationJson = JSON.stringify({
      scores: { accuracy: 4, structure: 4, examples: 3 },
      feedback: {
        accuracy: 'Giải thích chính xác cơ chế B-Tree index.',
        structure: 'Trình bày mạch lạc theo từng ý.',
        examples: 'Ví dụ bảng users phù hợp thực tế.',
      },
      evidence_quotes: [
        {
          criterion: 'accuracy',
          quote: 'trích dẫn bịa không có trong câu trả lời',
          comment: 'Đúng cơ chế.',
          missing_content: false,
        },
        {
          criterion: 'structure',
          quote: 'Đầu tiên là khái niệm, sau đó là nhược điểm',
          comment: 'Có cấu trúc rõ ràng.',
          missing_content: false,
        },
        {
          criterion: 'examples',
          quote: 'ví dụ bảng users tìm theo email',
          comment: 'Có ví dụ cụ thể.',
          missing_content: false,
        },
      ],
      is_off_topic: false,
      next_action: 'next_question',
      follow_up_question: null,
    });

    // Case 1: attempt 1 has bad citation -> repair attempt 2 also bad -> stops at 2 calls, marks accuracy unverified & null quote
    const gen1 = vi
      .fn()
      .mockResolvedValueOnce({ text: badCitationJson })
      .mockResolvedValueOnce({ text: badCitationJson });

    const out1 = await gradeTurnWithVerification({
      role: 'backend',
      level: 'intern',
      questionPrompt: 'Giải thích Index trong SQL?',
      keyPoints: ['B-Tree giúp tìm kiếm nhanh'],
      followupCount: 0,
      offTopicWarned: false,
      turns,
      perCallTimeoutMs: 25_000,
      deadlineMs: 60_000,
      maxCalls: 2,
      now: () => 1_000,
      sleep: async () => {},
      client: { models: { generateContent: gen1 } },
    });

    expect(gen1).toHaveBeenCalledTimes(2);
    expect(out1.callsUsed).toBe(2);
    const acc1 = out1.verifiedEvidence.find((e) => e.criterion === 'accuracy');
    expect(acc1?.citationStatus).toBe('unverified');
    expect(acc1?.originalQuote).toBeNull();

    // Case 2: attempt 1 hits 429, attempt 2 succeeds with bad citation -> budget callsUsed===2 -> NO 3rd call!
    const rateLimitErr = Object.assign(new Error('429'), { status: 429 });
    const gen2 = vi
      .fn()
      .mockRejectedValueOnce(rateLimitErr)
      .mockResolvedValueOnce({ text: badCitationJson });

    const out2 = await gradeTurnWithVerification({
      role: 'backend',
      level: 'intern',
      questionPrompt: 'Giải thích Index trong SQL?',
      keyPoints: ['B-Tree giúp tìm kiếm nhanh'],
      followupCount: 0,
      offTopicWarned: false,
      turns,
      perCallTimeoutMs: 25_000,
      deadlineMs: 60_000,
      maxCalls: 2,
      now: () => 1_000,
      sleep: async () => {},
      client: { models: { generateContent: gen2 } },
    });

    expect(gen2).toHaveBeenCalledTimes(2);
    expect(out2.callsUsed).toBe(2);
    expect(out2.verifiedEvidence.find((e) => e.criterion === 'accuracy')?.citationStatus).toBe(
      'unverified'
    );
  });

  it('throws AI_INVALID_SCHEMA when both attempts fail schema validation', async () => {
    const gen = vi
      .fn()
      .mockResolvedValueOnce({ text: '{bad json' })
      .mockResolvedValueOnce({ text: '{"scores":{}}' });

    await expect(
      callGeminiStructured({
        systemInstruction: 'sys',
        contents: 'content',
        perCallTimeoutMs: 25_000,
        deadlineMs: 60_000,
        maxCalls: 2,
        now: () => 1_000,
        sleep: async () => {},
        client: { models: { generateContent: gen } },
      })
    ).rejects.toBeInstanceOf(AiServiceError);
    expect(gen).toHaveBeenCalledTimes(2);
  });

  it('validates Bearer JWT via requireAuth and UUID via extractSessionId', async () => {
    const noAuthReq = new Request('https://example.com/api/sessions');
    await expect(requireAuth(noAuthReq)).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 401,
    });

    const validReq = new Request('https://example.com/api/sessions', {
      headers: { Authorization: 'Bearer valid-jwt' },
    });
    const fakeAdmin = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: 'user-123', email: 'sv@example.edu.vn' } },
          error: null,
        }),
      },
    };
    const user = await requireAuth(
      validReq,
      fakeAdmin as unknown as Parameters<typeof requireAuth>[1]
    );
    expect(user).toEqual({ userId: 'user-123', email: 'sv@example.edu.vn' });

    const validUuid = '11111111-1111-4111-8111-111111111111';
    expect(
      extractSessionId(new Request(`https://example.com/api/sessions/${validUuid}/answer`))
    ).toBe(validUuid);
    expect(() =>
      extractSessionId(new Request('https://example.com/api/sessions/not-a-uuid/answer'))
    ).toThrow(ApiError);
  });
});
