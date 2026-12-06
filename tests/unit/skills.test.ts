import { describe, expect, it } from 'vitest';
import {
  CURATED_SKILLS,
  CUSTOM_SKILL_MAX_LENGTH,
  allocateQuestionsBySkills,
  getSuggestedSkillSlugs,
  normalizeCustomSkillName,
  validateSelectedSkills,
} from '../../shared/skills';
import type { SelectedSkillInput } from '../../shared/types';

describe('shared/skills (12 curated skills, 5 roles, 1..min(4,N), floor(N/K))', () => {
  it('defines exactly 12 curated skills with unique slugs', () => {
    expect(CURATED_SKILLS).toHaveLength(12);
    expect(new Set(CURATED_SKILLS.map((s) => s.slug)).size).toBe(12);
  });

  it('suggests default skill slugs for all 5 roles', () => {
    expect(getSuggestedSkillSlugs('frontend')).toEqual(['javascript-typescript', 'react', 'html-css']);
    expect(getSuggestedSkillSlugs('backend')).toEqual(['nodejs-rest-api', 'sql-db', 'oop-dsa']);
    expect(getSuggestedSkillSlugs('fullstack')).toEqual([
      'javascript-typescript',
      'react',
      'nodejs-rest-api',
      'sql-db',
    ]);
    expect(getSuggestedSkillSlugs('mobile')).toEqual(['javascript-typescript', 'oop-dsa', 'git']);
    expect(getSuggestedSkillSlugs('devops')).toEqual(['docker-cicd', 'git', 'python', 'sql-db']);
  });

  it('allocates N questions evenly with floor(N/K) and remainder +1 to earliest selected skills', () => {
    const three: SelectedSkillInput[] = [
      { type: 'curated', slug: 'react', label: 'React' },
      { type: 'curated', slug: 'sql-db', label: 'SQL & CSDL' },
      { type: 'curated', slug: 'git', label: 'Git' },
    ];
    expect(allocateQuestionsBySkills(three, 5).map((x) => x.count)).toEqual([2, 2, 1]);
    expect(allocateQuestionsBySkills(three, 3).map((x) => x.count)).toEqual([1, 1, 1]);

    const four: SelectedSkillInput[] = [
      ...three,
      { type: 'custom', label: 'Flutter' },
    ];
    expect(allocateQuestionsBySkills(four, 7).map((x) => x.count)).toEqual([2, 2, 2, 1]);
    expect(allocateQuestionsBySkills(four, 5).map((x) => x.count)).toEqual([2, 1, 1, 1]);
  });

  it('validates 1..min(4, N) skill bounds, rejects 4 skills for N=3 (RF #3), duplicates, empty & >40 chars', () => {
    const four: SelectedSkillInput[] = [
      { type: 'curated', slug: 'javascript-typescript', label: 'JavaScript/TypeScript' },
      { type: 'curated', slug: 'react', label: 'React' },
      { type: 'curated', slug: 'nodejs-rest-api', label: 'Node.js/REST API' },
      { type: 'curated', slug: 'sql-db', label: 'SQL & CSDL' },
    ];
    expect(validateSelectedSkills([], 5).ok).toBe(false);
    expect(validateSelectedSkills(four, 3).ok).toBe(false);
    expect(validateSelectedSkills(four, 5).ok).toBe(true);
    expect(validateSelectedSkills([...four, { type: 'custom', label: 'Flutter' }], 7).ok).toBe(false);

    // Custom skill length, sanitization (<, >, `) & duplicate checks
    expect(normalizeCustomSkillName('  Flutter   SDK  ')).toBe('Flutter SDK');
    expect(normalizeCustomSkillName('C++ <STL> `v2`')).toBe('C++ STL v2');
    expect(validateSelectedSkills([{ type: 'custom', label: '<<<>>>' }], 5).ok).toBe(false);
    const stlRes = validateSelectedSkills([{ type: 'custom', label: 'C++ <STL>' }], 3);
    expect(stlRes.ok).toBe(true);
    if (stlRes.ok) {
      expect(stlRes.normalized[0]?.label).toBe('C++ STL');
    }
    expect(validateSelectedSkills([{ type: 'custom', label: '   ' }], 5).ok).toBe(false);
    expect(
      validateSelectedSkills([{ type: 'custom', label: 'A'.repeat(CUSTOM_SKILL_MAX_LENGTH + 1) }], 5).ok
    ).toBe(false);
    expect(
      validateSelectedSkills(
        [
          { type: 'custom', label: 'Flutter' },
          { type: 'custom', label: 'flutter' },
        ],
        5
      ).ok
    ).toBe(false);
  });
});
