import { describe, expect, it } from 'vitest';
import {
  normalizeCandidateQuote,
  verifyAllCriteriaCitations,
  verifyQuoteAgainstTurns,
} from '../../shared/citation';

describe('shared/citation (Unicode NFC, whitespace, punctuation, exact span mapping)', () => {
  it('matches NFD Vietnamese text with multi-whitespace/newlines and returns exact original substring', () => {
    // "thiết kế" encoded in NFD (e + \u0302 + \u0301)
    const nfdOriginal =
      'Trong du\u031b\u0323 a\u0301n, tôi thie\u0302\u0301t   ke\u0302\u0301\n  ba\u0309ng orders với khóa ngoại user_id!';
    const nfcQuote = '  "Thiết kế bảng orders với khóa ngoại user_id."  ';

    expect(normalizeCandidateQuote(nfcQuote)).toBe('thiết kế bảng orders với khóa ngoại user_id');

    const res = verifyQuoteAgainstTurns(nfcQuote, [
      { id: 'turn-1', userAnswer: nfdOriginal },
    ]);
    expect(res.verified).toBe(true);
    expect(res.sourceTurnId).toBe('turn-1');
    expect(res.originalQuote).toBe(
      'thie\u0302\u0301t   ke\u0302\u0301\n  ba\u0309ng orders với khóa ngoại user_id'
    );
  });

  it('finds quotes from follow-up turn #2 and attributes correct sourceTurnId', () => {
    const res = verifyQuoteAgainstTurns('dùng B-Tree index trên cột email', [
      { id: 'turn-1', userAnswer: 'Index giúp tăng tốc độ truy vấn dữ liệu trong SQL.' },
      {
        id: 'turn-2',
        userAnswer: 'Cụ thể em đã dùng B-Tree index trên cột email để tìm user nhanh hơn.',
      },
    ]);
    expect(res).toEqual({
      verified: true,
      sourceTurnId: 'turn-2',
      originalQuote: 'dùng B-Tree index trên cột email',
    });
  });

  it('rejects fabricated or too-short quotes', () => {
    const fabricated = verifyQuoteAgainstTurns('Redis Cluster với 6 node master', [
      { id: 'turn-1', userAnswer: 'Em dùng cache đơn giản trong bộ nhớ cục bộ.' },
    ]);
    expect(fabricated).toEqual({
      verified: false,
      sourceTurnId: null,
      originalQuote: null,
    });

    const tooShort = verifyQuoteAgainstTurns('ab', [
      { id: 'turn-1', userAnswer: 'ab cd ef gh ij kl' },
    ]);
    expect(tooShort.verified).toBe(false);
  });

  it('classifies verified, missing_content (score 0-1), and unverified correctly', () => {
    const turns = [
      {
        id: 'turn-1',
        userAnswer:
          'GET dùng để đọc dữ liệu và idempotent, còn POST dùng để tạo mới tài nguyên trên server.',
      },
    ];
    const items = verifyAllCriteriaCitations(
      {
        scores: { accuracy: 4, structure: 3, examples: 0 },
        feedback: {
          accuracy: 'Giải thích đúng GET và POST.',
          structure: 'Trình bày khá rõ ràng.',
          examples: 'Chưa có ví dụ cụ thể trong câu trả lời.',
        },
        evidence_quotes: [
          {
            criterion: 'accuracy',
            quote: 'GET dùng để đọc dữ liệu và idempotent',
            comment: 'Nêu đúng bản chất GET.',
            missing_content: false,
          },
          {
            criterion: 'structure',
            quote: 'trích dẫn bịa hoàn toàn không có trong bài làm',
            comment: 'Mạch lạc.',
            missing_content: false,
          },
          {
            criterion: 'examples',
            quote: '',
            comment: 'Không có ví dụ.',
            missing_content: true,
          },
        ],
        is_off_topic: false,
        next_action: 'next_question',
        follow_up_question: null,
      },
      turns
    );

    const byCriterion = Object.fromEntries(items.map((i) => [i.criterion, i]));
    expect(byCriterion.accuracy.citationStatus).toBe('verified');
    expect(byCriterion.accuracy.originalQuote).toBe('GET dùng để đọc dữ liệu và idempotent');
    expect(byCriterion.structure.citationStatus).toBe('unverified');
    expect(byCriterion.structure.originalQuote).toBeNull();
    expect(byCriterion.examples.citationStatus).toBe('missing_content');
    expect(byCriterion.examples.originalQuote).toBeNull();
  });

  it('matches English quotes with apostrophes, smart quotes, inline code and punctuation (AC-V2-15, RF #4)', () => {
    const answer =
      'In React, `useEffect`’s cleanup runs before the next effect execution; e.g., calling `controller.abort()` prevents race conditions.';
    const res = verifyQuoteAgainstTurns(
      '"`useEffect`\'s cleanup runs before the next effect execution;"',
      [{ id: 'turn-en-1', userAnswer: answer }]
    );
    expect(res.verified).toBe(true);
    expect(res.sourceTurnId).toBe('turn-en-1');
    expect(res.originalQuote).toBe('`useEffect`’s cleanup runs before the next effect execution');
  });
});
