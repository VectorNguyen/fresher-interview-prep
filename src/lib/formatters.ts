import { toScore100 } from '../../shared/scoring';
import type { Criterion, Level, Role, SessionMode, SessionStatus } from '../../shared/types';

export const MODE_LABELS: Record<SessionMode, string> = {
  practice: 'Ôn tập',
  exam: 'Thi thật',
};

export const ROLE_LABELS: Record<Role, string> = {
  frontend: 'Frontend',
  backend: 'Backend',
  fullstack: 'Fullstack',
  mobile: 'Mobile',
  devops: 'DevOps',
};

export const LEVEL_LABELS: Record<Level, string> = {
  intern: 'Intern',
  fresher: 'Fresher',
};

export const STATUS_LABELS: Record<SessionStatus, string> = {
  in_progress: 'Đang làm dở',
  completed: 'Hoàn thành',
  ended_early: 'Kết thúc sớm',
  grading_failed: 'Chờ chấm',
  cancelled: 'Đã hủy',
};

export const CRITERION_LABELS: Record<Criterion, string> = {
  accuracy: 'Độ đúng kỹ thuật',
  structure: 'Cấu trúc trình bày',
  examples: 'Ví dụ cụ thể',
};

const VN_DATE_TIME = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const VN_DATE = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export function formatDateTimeVN(iso: string): string {
  return VN_DATE_TIME.format(new Date(iso));
}

export function formatDateVN(iso: string): string {
  return VN_DATE.format(new Date(iso));
}

export function formatScore(score: number | null | undefined): string {
  return score === null || score === undefined ? '--' : score.toFixed(1);
}

export function formatScore100(score5: number | null | undefined): string {
  if (score5 === null || score5 === undefined || !Number.isFinite(score5)) return '--';
  return `${toScore100(score5)}/100`;
}
