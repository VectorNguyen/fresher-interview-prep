import {
  CURATED_SKILL_BY_SLUG,
  CUSTOM_SKILL_MAX_LENGTH,
  getSuggestedSkillSlugs,
  normalizeCustomSkillName,
  validateSelectedSkills,
} from '../../shared/skills';
import type { Role, SelectedSkillInput, TargetQuestionCount } from '../../shared/types';
import { ApiClientError } from './apiClient';
import type { SetupState } from './viewModels';

export function buildSuggestedSkills(
  role: Role,
  availableSkills?: ReadonlyArray<{ slug: string; name: string }>
): SelectedSkillInput[] {
  const nameBySlug = new Map<string, string>();
  if (availableSkills) {
    for (const s of availableSkills) nameBySlug.set(s.slug, s.name);
  }
  return getSuggestedSkillSlugs(role)
    .map((slug): SelectedSkillInput | null => {
      const label = nameBySlug.get(slug) ?? CURATED_SKILL_BY_SLUG.get(slug)?.nameVi;
      return label ? { type: 'curated', slug, label } : null;
    })
    .filter((item): item is SelectedSkillInput => item !== null);
}

export function isSameSkill(a: SelectedSkillInput, b: SelectedSkillInput): boolean {
  if (a.type === 'curated' && b.type === 'curated') return a.slug === b.slug;
  if (a.type === 'custom' && b.type === 'custom') {
    return normalizeCustomSkillName(a.label).toLowerCase() === normalizeCustomSkillName(b.label).toLowerCase();
  }
  return false;
}

export function removeSkill(
  selected: ReadonlyArray<SelectedSkillInput>,
  target: SelectedSkillInput
): SelectedSkillInput[] {
  return selected.filter((item) => !isSameSkill(item, target));
}

export function toggleCuratedSkill(
  selected: ReadonlyArray<SelectedSkillInput>,
  skill: { slug: string; label: string },
  maxSkills: number
): { next: SelectedSkillInput[]; error: string | null } {
  const exists = selected.some((s) => s.type === 'curated' && s.slug === skill.slug);
  if (exists) {
    return { next: selected.filter((s) => !(s.type === 'curated' && s.slug === skill.slug)), error: null };
  }
  if (selected.length >= maxSkills) {
    return {
      next: [...selected],
      error: `Tối đa ${maxSkills} kỹ năng cho buổi này. Hãy bỏ bớt 1 kỹ năng trước khi chọn thêm.`,
    };
  }
  return { next: [...selected, { type: 'curated', slug: skill.slug, label: skill.label }], error: null };
}

export function addCustomSkill(
  selected: ReadonlyArray<SelectedSkillInput>,
  rawInput: string,
  maxSkills: number
): { next: SelectedSkillInput[]; error: string | null } {
  const clean = normalizeCustomSkillName(rawInput);
  if (clean.length === 0) {
    return { next: [...selected], error: 'Vui lòng nhập tên kỹ năng trước khi thêm.' };
  }
  if (clean.length > CUSTOM_SKILL_MAX_LENGTH) {
    return {
      next: [...selected],
      error: `Tên kỹ năng tự nhập tối đa ${CUSTOM_SKILL_MAX_LENGTH} ký tự.`,
    };
  }
  if (selected.length >= maxSkills) {
    return {
      next: [...selected],
      error: `Tối đa ${maxSkills} kỹ năng cho buổi này. Hãy bỏ bớt 1 kỹ năng trước khi thêm.`,
    };
  }
  const lower = clean.toLowerCase();
  const duplicate = selected.some(
    (s) =>
      normalizeCustomSkillName(s.label).toLowerCase() === lower ||
      (s.type === 'curated' && s.slug.toLowerCase() === lower)
  );
  if (duplicate) {
    return { next: [...selected], error: `Kỹ năng "${clean}" đã có trong danh sách đã chọn.` };
  }
  return { next: [...selected, { type: 'custom', label: clean }], error: null };
}

/** Chỉ cho bắt đầu khi đã tải xong, không có buổi `in_progress`, không đang gửi và kỹ năng hợp lệ. */
export function canStartSession(
  state: SetupState | null,
  submitting: boolean,
  selected?: ReadonlyArray<SelectedSkillInput>,
  targetQuestionCount?: TargetQuestionCount
): boolean {
  if (state === null || state.activeSession !== null || submitting) return false;
  if (selected !== undefined && targetQuestionCount !== undefined) {
    return validateSelectedSkills(selected, targetQuestionCount).ok;
  }
  return true;
}

export type CreateSessionErrorAction =
  | { kind: 'redirect'; sessionId: string }
  | { kind: 'message'; message: string };

/** Ánh xạ lỗi `POST /api/sessions` (409 buổi dở → chuyển tới buổi đó). */
export function resolveCreateSessionError(error: unknown): CreateSessionErrorAction {
  if (error instanceof ApiClientError) {
    if (error.code === 'ACTIVE_SESSION_EXISTS') {
      const id = (error.details as { activeSessionId?: string } | undefined)?.activeSessionId;
      if (id) return { kind: 'redirect', sessionId: id };
    }
    return { kind: 'message', message: error.message };
  }
  return { kind: 'message', message: error instanceof Error ? error.message : 'Không thể tạo buổi phỏng vấn.' };
}
