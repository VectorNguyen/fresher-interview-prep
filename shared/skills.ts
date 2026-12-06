import type { Role, SelectedSkillInput, TargetQuestionCount } from './types.js';

export interface CuratedSkillDef {
  slug: string;
  nameVi: string;
  nameEn: string;
  category: 'frontend' | 'backend' | 'language' | 'database' | 'tooling' | 'cs_core';
}

export const CUSTOM_SKILL_MAX_LENGTH = 40;
export const MAX_SELECTED_SKILLS = 4;

export const CURATED_SKILLS: readonly CuratedSkillDef[] = [
  { slug: 'javascript-typescript', nameVi: 'JavaScript/TypeScript', nameEn: 'JavaScript/TypeScript', category: 'frontend' },
  { slug: 'react', nameVi: 'React', nameEn: 'React', category: 'frontend' },
  { slug: 'html-css', nameVi: 'HTML/CSS', nameEn: 'HTML/CSS', category: 'frontend' },
  { slug: 'java', nameVi: 'Java', nameEn: 'Java', category: 'language' },
  { slug: 'csharp-dotnet', nameVi: 'C#/.NET', nameEn: 'C#/.NET', category: 'language' },
  { slug: 'python', nameVi: 'Python', nameEn: 'Python', category: 'language' },
  { slug: 'cpp', nameVi: 'C++', nameEn: 'C++', category: 'language' },
  { slug: 'sql-db', nameVi: 'SQL & CSDL', nameEn: 'SQL & Databases', category: 'database' },
  { slug: 'nodejs-rest-api', nameVi: 'Node.js/REST API', nameEn: 'Node.js/REST API', category: 'backend' },
  { slug: 'git', nameVi: 'Git', nameEn: 'Git', category: 'tooling' },
  { slug: 'docker-cicd', nameVi: 'Docker & CI/CD', nameEn: 'Docker & CI/CD', category: 'tooling' },
  { slug: 'oop-dsa', nameVi: 'OOP & Cấu trúc dữ liệu', nameEn: 'OOP & Data Structures', category: 'cs_core' },
] as const;

export const CURATED_SKILL_BY_SLUG: ReadonlyMap<string, CuratedSkillDef> = new Map(
  CURATED_SKILLS.map((s) => [s.slug, s])
);

const ROLE_SUGGESTED_SLUGS: Record<Role, readonly string[]> = {
  frontend: ['javascript-typescript', 'react', 'html-css'],
  backend: ['nodejs-rest-api', 'sql-db', 'oop-dsa'],
  fullstack: ['javascript-typescript', 'react', 'nodejs-rest-api', 'sql-db'],
  mobile: ['javascript-typescript', 'oop-dsa', 'git'],
  devops: ['docker-cicd', 'git', 'python', 'sql-db'],
};

export function getSuggestedSkillSlugs(role: Role): string[] {
  return [...ROLE_SUGGESTED_SLUGS[role]];
}

export function normalizeCustomSkillName(name: string): string {
  return name.replace(/[\r\n\t<>`]/g, '').trim().replace(/\s+/g, ' ');
}

export type SkillValidationResult =
  | { ok: true; normalized: SelectedSkillInput[] }
  | { ok: false; message: string };

export function validateSelectedSkills(
  skills: ReadonlyArray<SelectedSkillInput>,
  targetQuestionCount: TargetQuestionCount
): SkillValidationResult {
  const maxSkills = Math.min(MAX_SELECTED_SKILLS, targetQuestionCount);

  if (skills.length < 1) {
    return { ok: false, message: 'Vui lòng chọn tối thiểu 1 kỹ năng.' };
  }
  if (skills.length > maxSkills) {
    return {
      ok: false,
      message: `Số kỹ năng tối đa cho buổi ${targetQuestionCount} câu là ${maxSkills}.`,
    };
  }

  const seenKeys = new Set<string>();
  const normalized: SelectedSkillInput[] = [];

  for (const item of skills) {
    if (item.type === 'curated') {
      const def = CURATED_SKILL_BY_SLUG.get(item.slug);
      if (!def) {
        return { ok: false, message: `Kỹ năng không hợp lệ: ${item.slug}.` };
      }
      const key = `curated:${def.slug}`;
      if (seenKeys.has(key)) {
        return { ok: false, message: `Kỹ năng bị trùng lặp: ${def.nameVi}.` };
      }
      seenKeys.add(key);
      normalized.push({ type: 'curated', slug: def.slug, label: def.nameVi });
    } else {
      const clean = normalizeCustomSkillName(item.label);
      if (clean.length === 0) {
        return { ok: false, message: 'Tên kỹ năng tự nhập không được để trống.' };
      }
      if (clean.length > CUSTOM_SKILL_MAX_LENGTH) {
        return {
          ok: false,
          message: `Tên kỹ năng tự nhập tối đa ${CUSTOM_SKILL_MAX_LENGTH} ký tự.`,
        };
      }
      const key = `custom:${clean.toLowerCase()}`;
      if (seenKeys.has(key)) {
        return { ok: false, message: `Kỹ năng tự nhập bị trùng lặp: ${clean}.` };
      }
      seenKeys.add(key);
      normalized.push({ type: 'custom', label: clean });
    }
  }

  return { ok: true, normalized };
}

export interface SkillQuestionAllocation {
  skill: SelectedSkillInput;
  count: number;
}

/** Phân bổ N câu cho K kỹ năng theo floor(N/K), phần dư +1 cho các kỹ năng chọn sớm hơn. */
export function allocateQuestionsBySkills(
  skills: ReadonlyArray<SelectedSkillInput>,
  targetQuestionCount: TargetQuestionCount
): SkillQuestionAllocation[] {
  if (skills.length === 0) return [];
  const base = Math.floor(targetQuestionCount / skills.length);
  const remainder = targetQuestionCount % skills.length;
  return skills.map((skill, idx) => ({
    skill,
    count: base + (idx < remainder ? 1 : 0),
  }));
}
