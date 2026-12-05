import type { InterviewLanguage, Level, Role, SessionMode, TargetQuestionCount } from '../../shared/types';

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
    description: 'HTML/CSS & Responsive, JavaScript/TypeScript, React, hiệu năng & bảo mật web.',
    icon: 'web',
  },
  {
    value: 'backend',
    label: 'Backend',
    description: 'Node.js/REST API, SQL & CSDL, OOP & Cấu trúc dữ liệu, xử lý lỗi & bảo mật API.',
    icon: 'dns',
  },
  {
    value: 'fullstack',
    label: 'Fullstack',
    description: 'Luồng dữ liệu FE–BE, JavaScript/TypeScript, React, Node.js/REST API & SQL.',
    icon: 'layers',
  },
  {
    value: 'mobile',
    label: 'Mobile',
    description: 'JavaScript/TypeScript, OOP & Cấu trúc dữ liệu, Git và kỹ năng Mobile tự nhập.',
    icon: 'smartphone',
  },
  {
    value: 'devops',
    label: 'DevOps',
    description: 'Docker & CI/CD, Git, Python, SQL & CSDL và quy trình triển khai hệ thống.',
    icon: 'terminal',
  },
];

export interface ModeOption {
  value: SessionMode;
  label: string;
  badge: string;
  description: string;
}

export const MODE_OPTIONS: readonly ModeOption[] = [
  {
    value: 'practice',
    label: 'Ôn tập (Practice)',
    badge: 'Học nhanh',
    description:
      'Có nút Gợi ý trước khi nộp; xem ngay điểm /100, nhận xét trích dẫn và đáp án chuẩn sau mỗi câu. Không hỏi tiếp nối.',
  },
  {
    value: 'exam',
    label: 'Thi thật (Exam)',
    badge: 'Tính tiến bộ',
    description:
      'Ẩn điểm và đáp án trong buổi; tối đa 2 câu hỏi tiếp nối mỗi câu chính. Tổng hợp vào biểu đồ tiến bộ Lịch sử.',
  },
];

export interface LanguageOption {
  value: InterviewLanguage;
  label: string;
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { value: 'vi', label: 'Tiếng Việt' },
  { value: 'en', label: 'English' },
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
