import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const EXPECTED_SKILL_SLUGS = [
  'javascript-typescript',
  'react',
  'html-css',
  'java',
  'csharp-dotnet',
  'python',
  'cpp',
  'sql-db',
  'nodejs-rest-api',
  'git',
  'docker-cicd',
  'oop-dsa',
] as const;

interface V2QuestionEntry {
  slug: string;
  skillSlug: string;
  role: 'frontend' | 'backend' | 'fullstack' | 'mobile' | 'devops';
  level: 'intern' | 'fresher';
  topic: string;
  promptVi: string;
  promptEn: string;
  hintVi: string;
  hintEn: string;
  keyPointsVi: string[];
  keyPointsEn: string[];
  sampleAnswerVi: string;
  sampleAnswerEn: string;
}

function loadAllV2Questions(): V2QuestionEntry[] {
  const dir = path.resolve(process.cwd(), 'supabase/data/v2-questions');
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  return files.flatMap((file) => {
    const raw = fs.readFileSync(path.join(dir, file), 'utf8');
    return JSON.parse(raw) as V2QuestionEntry[];
  });
}

describe('V2 Curated Question Bank (~240 bilingual questions, AC-V2-04)', () => {
  it('covers all 12 curated skills x 2 levels with >= 10 unique questions per pair', () => {
    const questions = loadAllV2Questions();
    expect(questions.length).toBeGreaterThanOrEqual(240);

    const slugs = new Set<string>();
    const counts = new Map<string, number>();

    for (const q of questions) {
      expect(slugs.has(q.slug), `Duplicate slug: ${q.slug}`).toBe(false);
      slugs.add(q.slug);
      expect(EXPECTED_SKILL_SLUGS).toContain(q.skillSlug);
      expect(['intern', 'fresher']).toContain(q.level);
      const key = `${q.skillSlug}:${q.level}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    for (const skill of EXPECTED_SKILL_SLUGS) {
      for (const level of ['intern', 'fresher'] as const) {
        const key = `${skill}:${level}`;
        expect(counts.get(key) ?? 0, `Pair ${key} has < 10 questions`).toBeGreaterThanOrEqual(10);
      }
    }
  });

  it('every question has complete VI+EN prompt, non-leaking hint, >=3 key_points, and sample answer', () => {
    const questions = loadAllV2Questions();
    expect(questions.length).toBeGreaterThanOrEqual(240);

    for (const q of questions) {
      expect(q.promptVi.trim().length, `${q.slug} promptVi`).toBeGreaterThanOrEqual(20);
      expect(q.promptEn.trim().length, `${q.slug} promptEn`).toBeGreaterThanOrEqual(20);
      expect(q.hintVi.trim().length, `${q.slug} hintVi`).toBeGreaterThanOrEqual(15);
      expect(q.hintEn.trim().length, `${q.slug} hintEn`).toBeGreaterThanOrEqual(15);
      expect(q.sampleAnswerVi.trim().length, `${q.slug} sampleAnswerVi`).toBeGreaterThanOrEqual(35);
      expect(q.sampleAnswerEn.trim().length, `${q.slug} sampleAnswerEn`).toBeGreaterThanOrEqual(35);

      expect(q.hintVi.trim()).not.toBe(q.sampleAnswerVi.trim());
      expect(q.hintEn.trim()).not.toBe(q.sampleAnswerEn.trim());

      expect(q.keyPointsVi.length, `${q.slug} keyPointsVi`).toBeGreaterThanOrEqual(3);
      expect(q.keyPointsEn.length, `${q.slug} keyPointsEn`).toBeGreaterThanOrEqual(3);
      for (const kp of q.keyPointsVi) expect(kp.trim().length, `${q.slug} kpVi`).toBeGreaterThanOrEqual(10);
      for (const kp of q.keyPointsEn) expect(kp.trim().length, `${q.slug} kpEn`).toBeGreaterThanOrEqual(10);
    }
  });

  it('generates idempotent supabase/seed_v2_skills.sql with zero destructive DELETE/DROP/TRUNCATE', () => {
    const sqlPath = path.resolve(process.cwd(), 'supabase/seed_v2_skills.sql');
    expect(fs.existsSync(sqlPath)).toBe(true);
    const sql = fs.readFileSync(sqlPath, 'utf8');

    expect(sql).toMatch(/INSERT INTO public\.skills/i);
    expect(sql).toMatch(/INSERT INTO public\.questions/i);
    expect(sql).toMatch(/INSERT INTO public\.question_key_points/i);
    expect(sql).toMatch(/INSERT INTO public\.question_skills/i);
    expect(sql).toMatch(/ON CONFLICT/i);

    // Must never execute destructive SQL statements (line-start check avoids matching SQL terms inside question text)
    expect(sql).not.toMatch(/^\s*DELETE\s+FROM\b/im);
    expect(sql).not.toMatch(/^\s*TRUNCATE\b/im);
    expect(sql).not.toMatch(/^\s*DROP\s+TABLE\b/im);
  });
});
