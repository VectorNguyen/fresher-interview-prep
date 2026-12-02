import { describe, expect, it } from 'vitest';
import { GeminiGradingSchema, SubmitAnswerSchema } from '../../shared/schemas';

describe('shared/schemas', () => {
  const validPayload = {
    scores: { accuracy: 4, structure: 3, examples: 2 },
    feedback: {
      accuracy: 'Giải thích chính xác cơ chế cốt lõi.',
      structure: 'Bố cục rõ ràng, dễ theo dõi.',
      examples: 'Ví dụ còn hơi chung chung.',
    },
    evidence_quotes: [
      { criterion: 'accuracy', quote: 'B-Tree index', comment: 'Đúng bản chất', missing_content: false },
      { criterion: 'structure', quote: 'Đầu tiên là khái niệm', comment: 'Có mở bài', missing_content: false },
      { criterion: 'examples', quote: 'như bảng user', comment: 'Còn chung chung', missing_content: false },
    ],
    is_off_topic: false,
    next_action: 'next_question' as const,
    follow_up_question: 'Không dùng vì next_question',
  };

  it('normalizes follow_up_question to null when next_action is next_question', () => {
    const parsed = GeminiGradingSchema.parse(validPayload);
    expect(parsed.follow_up_question).toBeNull();
  });

  it('rejects missing_content=true when score >= 2', () => {
    const res = GeminiGradingSchema.safeParse({
      ...validPayload,
      evidence_quotes: [
        validPayload.evidence_quotes[0],
        validPayload.evidence_quotes[1],
        { criterion: 'examples', quote: '', comment: 'Thiếu ví dụ', missing_content: true },
      ],
    });
    expect(res.success).toBe(false);
  });

  it('rejects out-of-range scores and missing criteria', () => {
    const outOfRange = GeminiGradingSchema.safeParse({
      ...validPayload,
      scores: { accuracy: 10, structure: 3, examples: 2 },
    });
    expect(outOfRange.success).toBe(false);

    const missingCriterion = GeminiGradingSchema.safeParse({
      ...validPayload,
      evidence_quotes: [
        validPayload.evidence_quotes[0],
        validPayload.evidence_quotes[0],
        validPayload.evidence_quotes[1],
      ],
    });
    expect(missingCriterion.success).toBe(false);
  });

  it('rejects answers shorter than 10 characters after trim', () => {
    const res = SubmitAnswerSchema.safeParse({
      sessionQuestionId: '11111111-1111-4111-8111-111111111111',
      answerText: '   123456789   ',
    });
    expect(res.success).toBe(false);
  });
});
