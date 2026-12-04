export type UiScreenState = 'default' | 'loading' | 'empty' | 'error' | 'focus';

export type AvatarStageState = 'idle' | 'speaking' | 'listening' | 'thinking';

export type V2Role = 'Frontend' | 'Backend' | 'Fullstack' | 'Mobile' | 'DevOps';
export type V2Level = 'Intern' | 'Fresher';
export type V2Mode = 'practice' | 'exam';
export type V2Lang = 'vi' | 'en';
export type V2QuestionCount = 3 | 5 | 7;

export const V2_ROLES: V2Role[] = ['Frontend', 'Backend', 'Fullstack', 'Mobile', 'DevOps'];

export const V2_CURATED_SKILLS = [
  'JavaScript/TypeScript',
  'React',
  'HTML/CSS',
  'Java',
  'C#/.NET',
  'Python',
  'C++',
  'SQL & CSDL',
  'Node.js/REST API',
  'Git',
  'Docker & CI/CD',
  'OOP & Cấu trúc dữ liệu',
] as const;

export const V2_ROLE_SUGGESTIONS: Record<V2Role, string[]> = {
  Frontend: ['JavaScript/TypeScript', 'React', 'HTML/CSS'],
  Backend: ['Node.js/REST API', 'SQL & CSDL', 'OOP & Cấu trúc dữ liệu'],
  Fullstack: ['JavaScript/TypeScript', 'React', 'Node.js/REST API', 'SQL & CSDL'],
  Mobile: ['JavaScript/TypeScript', 'OOP & Cấu trúc dữ liệu', 'Git'],
  DevOps: ['Docker & CI/CD', 'Git', 'Python', 'SQL & CSDL'],
};
