import type { Criterion, GeminiGradingResult, VerifiedEvidenceItem } from './types.js';

export interface SpanRange {
  start: number;
  end: number;
}

export interface NormalizedTextWithSpans {
  normalized: string;
  origRange: SpanRange[];
}

const CLUSTER_RE = /\s+|\P{M}\p{M}*|\p{M}+/gu;
const EDGE_PUNCT_RE = /^[\p{P}\s]+|[\p{P}\s]+$/gu;
const REQUIRED_CRITERIA: Criterion[] = ['accuracy', 'structure', 'examples'];

function normalizeSmartPunctuation(text: string): string {
  return text.replace(/[’‘ʼ]/g, "'").replace(/[“”]/g, '"');
}

export function normalizeWithSpanMap(text: string): NormalizedTextWithSpans {
  const chars: string[] = [];
  const origRange: SpanRange[] = [];

  for (const match of text.matchAll(CLUSTER_RE)) {
    const rawCluster = match[0];
    const start = match.index ?? 0;
    const end = start + rawCluster.length;

    if (/^\s+$/.test(rawCluster)) {
      if (chars.length > 0 && chars[chars.length - 1] === ' ') {
        origRange[origRange.length - 1] = {
          start: origRange[origRange.length - 1].start,
          end,
        };
      } else {
        chars.push(' ');
        origRange.push({ start, end });
      }
      continue;
    }

    const normalizedCluster = normalizeSmartPunctuation(rawCluster.normalize('NFC')).toLowerCase();
    for (let i = 0; i < normalizedCluster.length; i += 1) {
      chars.push(normalizedCluster[i]);
      origRange.push({ start, end });
    }
  }

  return {
    normalized: chars.join(''),
    origRange,
  };
}

export function normalizeCandidateQuote(quote: string): string {
  return normalizeSmartPunctuation(quote.normalize('NFC'))
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(EDGE_PUNCT_RE, '')
    .trim();
}

export interface TurnAnswerInput {
  id: string;
  userAnswer: string;
}

export interface QuoteVerificationResult {
  verified: boolean;
  originalQuote: string | null;
  sourceTurnId: string | null;
}

export function verifyQuoteAgainstTurns(
  quote: string,
  turns: ReadonlyArray<TurnAnswerInput>
): QuoteVerificationResult {
  const normalizedQuote = normalizeCandidateQuote(quote);
  if (normalizedQuote.length < 3) {
    return { verified: false, originalQuote: null, sourceTurnId: null };
  }

  for (const turn of turns) {
    const { normalized, origRange } = normalizeWithSpanMap(turn.userAnswer);
    const matchStart = normalized.indexOf(normalizedQuote);
    if (matchStart === -1) continue;

    const matchEnd = matchStart + normalizedQuote.length;
    const rawStart = origRange[matchStart].start;
    const rawEnd = origRange[matchEnd - 1].end;
    const originalQuote = turn.userAnswer.slice(rawStart, rawEnd).trim();

    if (originalQuote.length > 0) {
      return {
        verified: true,
        originalQuote,
        sourceTurnId: turn.id,
      };
    }
  }

  return { verified: false, originalQuote: null, sourceTurnId: null };
}

export function verifyAllCriteriaCitations(
  grading: GeminiGradingResult,
  turns: ReadonlyArray<TurnAnswerInput>
): VerifiedEvidenceItem[] {
  return REQUIRED_CRITERIA.map((criterion) => {
    const score = grading.scores[criterion];
    const feedbackText = grading.feedback[criterion];
    const candidates = grading.evidence_quotes.filter((e) => e.criterion === criterion);

    const hasValidMissingContent =
      score <= 1 && candidates.some((c) => c.missing_content === true);

    for (const candidate of candidates) {
      if (candidate.missing_content) continue;
      const verified = verifyQuoteAgainstTurns(candidate.quote, turns);
      if (verified.verified && verified.originalQuote && verified.sourceTurnId) {
        return {
          criterion,
          feedbackText,
          originalQuote: verified.originalQuote,
          sourceTurnId: verified.sourceTurnId,
          citationStatus: 'verified',
        };
      }
    }

    if (hasValidMissingContent) {
      return {
        criterion,
        feedbackText,
        originalQuote: null,
        sourceTurnId: null,
        citationStatus: 'missing_content',
      };
    }

    return {
      criterion,
      feedbackText,
      originalQuote: null,
      sourceTurnId: null,
      citationStatus: 'unverified',
    };
  });
}
