import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GeminiClientLike } from '../../api/_lib/gemini';
import { ApiError } from '../../api/_lib/http';
import {
  createSession,
  getSessionView,
  requestHint,
  skipQuestion,
  submitAnswer,
  type ServiceDeps,
} from '../../api/_lib/sessionService';
import { MemoryRepo } from './helpers/memoryRepo';

const USER = 'user-v2-a';
const OTHER = 'user-v2-b';
const NOW = Date.parse('2026-12-05T03:00:00.000Z');

const EN_ANSWER =
  'In React, `useEffect`’s cleanup runs before the next effect execution. First I explain lifecycle, then show `controller.abort()` in fetch.';

function gradingJson(opts: {
  next?: 'follow_up' | 'next_question';
  followUp?: string | null;
  scores?: [number, number, number];
}) {
  const [a, s, e] = opts.scores ?? [4, 4, 3];
  return JSON.stringify({
    scores: { accuracy: a, structure: s, examples: e },
    feedback: {
      accuracy: 'Accurate explanation of cleanup timing.',
      structure: 'Clear logical progression.',
      examples: 'Concrete AbortController example.',
    },
    evidence_quotes: [
      {
        criterion: 'accuracy',
        quote: '`useEffect`\'s cleanup runs before the next effect execution',
        comment: 'Exact mechanism.',
        missing_content: false,
      },
      {
        criterion: 'structure',
        quote: 'First I explain lifecycle',
        comment: 'Clear sequence.',
        missing_content: false,
      },
      {
        criterion: 'examples',
        quote: 'show `controller.abort()` in fetch',
        comment: 'Practical example.',
        missing_content: false,
      },
    ],
    is_off_topic: false,
    next_action: opts.next ?? 'follow_up',
    follow_up_question: opts.followUp ?? 'What happens if the component unmounts mid-request?',
  });
}

function mockGemini(text: string) {
  const generateContent = vi.fn(async () => ({ text }));
  return {
    client: { models: { generateContent } } as unknown as GeminiClientLike,
    generateContent,
  };
}

async function expectApiError(p: Promise<unknown>, status: number, code: string) {
  await expect(p).rejects.toBeInstanceOf(ApiError);
  await p.catch((e: ApiError) => {
    expect(e.status).toBe(status);
    expect(e.code).toBe(code);
  });
}

let repo: MemoryRepo;
function deps(gemini?: GeminiClientLike): ServiceDeps {
  return { repo, gemini, now: () => NOW, random: () => 0.1 };
}

beforeEach(() => {
  repo = new MemoryRepo();
  repo.addSkillQuestions('react', 'fresher', 5);
  repo.addSkillQuestions('sql-db', 'fresher', 5);
});

describe('V2 Practice Mode, Exam Isolation & Security (T06 / RF #1)', () => {
  it('AC-V2-06: POST /hint on practice session returns localized hint, sets hint_used=true, 0 Gemini calls, no keyPoints', async () => {
    const s = await createSession(deps(), USER, {
      role: 'frontend',
      level: 'fresher',
      targetQuestionCount: 3,
      mode: 'practice',
      language: 'en',
      skills: [{ type: 'curated', slug: 'react', label: 'React' }],
    });
    const { client, generateContent } = mockGemini(gradingJson({}));
    const sqId = s.currentQuestion.sessionQuestionId;

    const hint = await requestHint(deps(client), USER, s.sessionId, { sessionQuestionId: sqId });
    expect(generateContent).not.toHaveBeenCalled();
    expect(hint.sessionQuestionId).toBe(sqId);
    expect(hint.hintUsed).toBe(true);
    expect(hint.hintText).toContain('Directional hint for react');
    expect(JSON.stringify(hint)).not.toMatch(/key_?points|sample_?answer/i);
    expect(repo.sessionQuestions.find((q) => q.id === sqId)?.hint_used).toBe(true);

    // Other user -> 404
    await expectApiError(requestHint(deps(client), OTHER, s.sessionId, { sessionQuestionId: sqId }), 404, 'SESSION_NOT_FOUND');

    // Pending question -> 409
    const sqs = await repo.listSessionQuestions(s.sessionId);
    await expectApiError(
      requestHint(deps(client), USER, s.sessionId, { sessionQuestionId: sqs[1].id }),
      409,
      'INVALID_SESSION_STATE'
    );
  });

  it('AC-V2-09/10: POST /hint on exam session is forbidden (403)', async () => {
    const s = await createSession(deps(), USER, {
      role: 'frontend',
      level: 'fresher',
      targetQuestionCount: 3,
      mode: 'exam',
      language: 'vi',
      skills: [{ type: 'curated', slug: 'react', label: 'React' }],
    });
    await expectApiError(
      requestHint(deps(), USER, s.sessionId, { sessionQuestionId: s.currentQuestion.sessionQuestionId }),
      403,
      'HINT_NOT_ALLOWED_IN_EXAM'
    );
  });

  it('AC-V2-06/07: practice POST /answer forces 0 follow-ups, returns practiceFeedback (/100 + referenceAnswer), no hint penalty, locks re-submit, and F5 restores safely', async () => {
    const s = await createSession(deps(), USER, {
      role: 'frontend',
      level: 'fresher',
      targetQuestionCount: 3,
      mode: 'practice',
      language: 'en',
      skills: [{ type: 'curated', slug: 'react', label: 'React' }],
    });
    const sq1 = s.currentQuestion.sessionQuestionId;
    await requestHint(deps(), USER, s.sessionId, { sessionQuestionId: sq1 });

    // Even when Gemini suggests follow_up, Practice mode MUST close question immediately (0 follow-ups)
    const { client } = mockGemini(gradingJson({ next: 'follow_up', scores: [4, 4, 3] }));
    const ans = await submitAnswer(deps(client), USER, s.sessionId, {
      sessionQuestionId: sq1,
      answerText: EN_ANSWER,
    });

    expect(ans.outcome).toBe('next_question');
    if (ans.outcome !== 'next_question') throw new Error('expected next_question');
    expect(ans.followupCount).toBe(0);
    expect(ans.practiceFeedback).toBeDefined();
    // 0.5*4 + 0.25*4 + 0.25*3 = 3.75 -> rounded 3.8 -> 76/100 (no penalty for hintUsed=true)
    expect(ans.practiceFeedback?.score100).toBe(76);
    expect(ans.practiceFeedback?.criteria100).toEqual({ accuracy: 80, structure: 80, examples: 60 });
    expect(ans.practiceFeedback?.hintUsed).toBe(true);
    expect(ans.practiceFeedback?.referenceAnswer.keyPoints.length).toBeGreaterThanOrEqual(1);
    expect(ans.practiceFeedback?.referenceAnswer.sampleAnswer).toContain('Concise reference answer');
    expect(ans.practiceFeedback?.evidence.every((e) => e.citationStatus === 'verified')).toBe(true);

    // Re-submitting answered question is blocked (409)
    await expectApiError(
      submitAnswer(deps(client), USER, s.sessionId, { sessionQuestionId: sq1, answerText: EN_ANSWER }),
      409,
      'INVALID_SESSION_STATE'
    );

    // F5 GET /sessions/:id returns practiceFeedback ONLY for answered q1, NOT for in_progress q2 or pending q3
    const view = await getSessionView(deps(), USER, s.sessionId);
    expect(view.questions[0].status).toBe('answered');
    expect(view.questions[0].hintText).toContain('Directional hint');
    expect(view.questions[0].practiceFeedback?.score100).toBe(76);
    expect(view.questions[0].practiceFeedback?.referenceAnswer.sampleAnswer).toContain('Concise reference answer');

    expect(view.questions[1].status).toBe('in_progress');
    expect(view.questions[1].hintText).toBeNull();
    expect(view.questions[1].practiceFeedback).toBeNull();

    expect(view.questions[2].status).toBe('pending');
    expect(view.questions[2].promptText).toBeNull();
    expect(view.questions[2].hintText).toBeNull();
    expect(view.questions[2].practiceFeedback).toBeNull();
  });

  it('AC-V2-08: practice POST /skip uses 0 Gemini calls, does NOT reveal referenceAnswer, advances directly', async () => {
    const s = await createSession(deps(), USER, {
      role: 'frontend',
      level: 'fresher',
      targetQuestionCount: 3,
      mode: 'practice',
      language: 'en',
      skills: [{ type: 'curated', slug: 'react', label: 'React' }],
    });
    const { client, generateContent } = mockGemini(gradingJson({}));
    const skipped = await skipQuestion(deps(client), USER, s.sessionId, {
      sessionQuestionId: s.currentQuestion.sessionQuestionId,
      confirmCancelIfEmpty: false,
    });
    expect(generateContent).not.toHaveBeenCalled();
    expect(skipped.outcome).toBe('next_question');
    if (skipped.outcome === 'next_question') {
      expect(skipped.nextQuestion.promptText).toContain('[EN]');
    }
    expect(JSON.stringify(skipped)).not.toMatch(/referenceAnswer|sampleAnswer|keyPoints|practiceFeedback/i);

    const view = await getSessionView(deps(), USER, s.sessionId);
    expect(view.questions[0].status).toBe('skipped');
    expect(view.questions[0].practiceFeedback).toBeNull();
  });

  it('AC-V2-09/10: exam POST /answer & GET /sessions/:id NEVER leak scores, feedback, hint or referenceAnswer', async () => {
    const s = await createSession(deps(), USER, {
      role: 'frontend',
      level: 'fresher',
      targetQuestionCount: 3,
      mode: 'exam',
      language: 'en',
      skills: [{ type: 'curated', slug: 'react', label: 'React' }],
    });
    const { client } = mockGemini(gradingJson({ next: 'next_question', followUp: null }));
    const ans = await submitAnswer(deps(client), USER, s.sessionId, {
      sessionQuestionId: s.currentQuestion.sessionQuestionId,
      answerText: EN_ANSWER,
    });
    expect(ans.outcome).toBe('next_question');
    expect('practiceFeedback' in ans).toBe(false);
    expect(JSON.stringify(ans)).not.toMatch(/score|feedback|referenceAnswer|sampleAnswer|keyPoints|hintText/i);

    const view = await getSessionView(deps(), USER, s.sessionId);
    expect(JSON.stringify(view)).not.toMatch(/score|feedback|referenceAnswer|sampleAnswer|keyPoints|hintText/i);
  });
});
