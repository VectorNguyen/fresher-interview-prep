import type { Level, Role, TargetQuestionCount } from '../../shared/types';

/** Nguyên văn Spec 4.3 — không được sửa câu chữ. */
export const AI_DISCLAIMER_TEXT =
  'Kết quả đánh giá do AI tạo ra chỉ mang tính tham khảo hỗ trợ luyện tập, không thay thế đánh giá tuyển dụng chính thức.';

export interface RoleOption {
  value: Role;
  label: string;
  description: string;
  icon: string;
}

export const ROLE_OPTIONS: readonly RoleOption[] = [
  {
    value: 'frontend',
    label: 'Frontend',
    description: 'HTML/CSS & Responsive, JavaScript/TypeScript, React, hiệu năng & bảo mật web cơ bản.',
    icon: 'web',
  },
  {
    value: 'backend',
    label: 'Backend',
    description: 'HTTP/REST API & Auth, cơ sở dữ liệu, kiến trúc & bất đồng bộ, xử lý lỗi & bảo mật API.',
    icon: 'dns',
  },
  {
    value: 'fullstack',
    label: 'Fullstack',
    description: 'Luồng dữ liệu FE–BE, tích hợp API & DB, state & caching, debug & deploy thực tế.',
    icon: 'layers',
  },
];

export interface LevelOption {
  value: Level;
  label: string;
  description: string;
}

export const LEVEL_OPTIONS: readonly LevelOption[] = [
  { value: 'intern', label: 'Intern', description: 'Kiến thức nền tảng, khái niệm cốt lõi, ví dụ từ bài tập/đồ án.' },
  { value: 'fresher', label: 'Fresher', description: 'Cơ chế sâu hơn, trade-off, xử lý lỗi và tình huống dự án thực tế.' },
];

export const QUESTION_COUNT_OPTIONS: readonly TargetQuestionCount[] = [3, 5, 7];
export const DEFAULT_QUESTION_COUNT: TargetQuestionCount = 5;
export const MIN_ANSWER_LENGTH = 10;
export const SLOW_AI_NOTICE_MS = 8_000;
export const SLOW_AI_NOTICE_TEXT = 'AI đang xử lý lâu hơn bình thường, vui lòng chờ thêm...';
