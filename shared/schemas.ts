import { z } from 'zod';
import { validateSelectedSkills } from './skills.js';
import type { Criterion } from './types.js';

export const RoleSchema = z.enum(['frontend', 'backend', 'fullstack', 'mobile', 'devops']);
export const LevelSchema = z.enum(['intern', 'fresher']);
export const SessionModeSchema = z.enum(['exam', 'practice']);
export const InterviewLanguageSchema = z.enum(['vi', 'en']);
export const AnswerSecondsSchema = z.union([z.literal(30), z.literal(45), z.literal(60)]);
export const FlowVersionSchema = z.enum(['v2', 'v3']);
export const AnswerSourceSchema = z.enum(['text', 'voice']);
export const TargetQuestionCountSchema = z.union([
  z.literal(3),
  z.literal(5),
  z.literal(7),
]);
export const CriterionSchema = z.enum(['accuracy', 'structure', 'examples']);

export const SelectedSkillInputSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('curated'),
    slug: z.string().trim().min(1),
    label: z.string().trim().min(1),
  }),
  z.object({
    type: z.literal('custom'),
    label: z.string(),
  }),
]);

export const CreateSessionSchema = z
  .object({
    role: RoleSchema,
    level: LevelSchema,
    targetQuestionCount: TargetQuestionCountSchema.default(5),
    mode: SessionModeSchema.default('exam'),
    language: InterviewLanguageSchema.default('vi'),
    answerSeconds: AnswerSecondsSchema.default(60),
    flowVersion: FlowVersionSchema.optional(),
    skills: z.array(SelectedSkillInputSchema).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.skills !== undefined) {
      const check = validateSelectedSkills(data.skills, data.targetQuestionCount);
      if (!check.ok) {
        ctx.addIssue({
          code: 'custom',
          path: ['skills'],
          message: check.message,
        });
      }
    }
  });

export const HintRequestSchema = z.object({
  sessionQuestionId: z.string().uuid(),
});

export const SubmitAnswerSchema = z.object({
  sessionQuestionId: z.string().uuid(),
  answerText: z
    .string()
    .refine((v) => v.trim().length >= 10, {
      message: 'Câu trả lời cần tối thiểu 10 ký tự.',
    }),
  retryTurnId: z.string().uuid().optional(),
});

export const SkipQuestionSchema = z.object({
  sessionQuestionId: z.string().uuid(),
  confirmCancelIfEmpty: z.boolean().optional().default(false),
});

export const SkipFollowupSchema = z.object({
  sessionQuestionId: z.string().uuid(),
});

export const FinishSessionSchema = z.object({
  mode: z.enum(['complete', 'early_exit']),
});

export const RegradeSessionSchema = z.object({
  reason: z.enum(['recover_failed', 'low_citation_manual']),
});

const RawEvidenceQuoteSchema = z.object({
  criterion: CriterionSchema,
  quote: z.string(),
  comment: z.string().trim().min(1),
  missing_content: z.boolean(),
});

const REQUIRED_CRITERIA: Criterion[] = ['accuracy', 'structure', 'examples'];

export const GeminiGradingSchema = z
  .object({
    scores: z.object({
      accuracy: z.number().int().min(0).max(5),
      structure: z.number().int().min(0).max(5),
      examples: z.number().int().min(0).max(5),
    }),
    feedback: z.object({
      accuracy: z.string().trim().min(5),
      structure: z.string().trim().min(5),
      examples: z.string().trim().min(5),
    }),
    evidence_quotes: z.array(RawEvidenceQuoteSchema).min(3),
    is_off_topic: z.boolean(),
    next_action: z.enum(['follow_up', 'next_question']),
    follow_up_question: z.string().nullable(),
    covered_key_points: z.array(z.number().int().min(0)).optional(),
    missing_key_points: z.array(z.number().int().min(0)).optional(),
  })
  .superRefine((data, ctx) => {
    const present = new Set<Criterion>(data.evidence_quotes.map((e) => e.criterion));
    for (const c of REQUIRED_CRITERIA) {
      if (!present.has(c)) {
        ctx.addIssue({
          code: 'custom',
          path: ['evidence_quotes'],
          message: `Missing evidence_quotes entry for criterion '${c}'`,
        });
      }
    }

    data.evidence_quotes.forEach((item, index) => {
      const scoreForCriterion = data.scores[item.criterion];
      if (item.missing_content) {
        if (scoreForCriterion >= 2) {
          ctx.addIssue({
            code: 'custom',
            path: ['evidence_quotes', index, 'missing_content'],
            message: `missing_content cannot be true when scores.${item.criterion} (${scoreForCriterion}) >= 2`,
          });
        }
      } else if (item.quote.trim().length < 3) {
        ctx.addIssue({
          code: 'custom',
          path: ['evidence_quotes', index, 'quote'],
          message: `quote must be at least 3 characters when missing_content is false`,
        });
      }
    });

    if (data.next_action === 'follow_up') {
      if (!data.follow_up_question || data.follow_up_question.trim().length < 10) {
        ctx.addIssue({
          code: 'custom',
          path: ['follow_up_question'],
          message: 'follow_up_question must be at least 10 characters when next_action is follow_up',
        });
      }
    }
  })
  .transform((data) => ({
    ...data,
    follow_up_question:
      data.next_action === 'next_question'
        ? null
        : data.follow_up_question?.trim() ?? null,
  }));
