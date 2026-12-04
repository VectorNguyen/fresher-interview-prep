import fs from 'node:fs';
import path from 'node:path';

const WORKDIR = process.cwd();
const DATA_DIR = path.join(WORKDIR, 'supabase', 'data', 'v2-questions');
const OUT_SQL = path.join(WORKDIR, 'supabase', 'seed_v2_skills.sql');

const SKILLS = [
  { slug: 'javascript-typescript', name: 'JavaScript/TypeScript', defaultRoles: ['frontend', 'fullstack', 'mobile'], order: 1 },
  { slug: 'react', name: 'React', defaultRoles: ['frontend', 'fullstack'], order: 2 },
  { slug: 'html-css', name: 'HTML/CSS', defaultRoles: ['frontend'], order: 3 },
  { slug: 'java', name: 'Java', defaultRoles: [], order: 4 },
  { slug: 'csharp-dotnet', name: 'C#/.NET', defaultRoles: [], order: 5 },
  { slug: 'python', name: 'Python', defaultRoles: ['devops'], order: 6 },
  { slug: 'cpp', name: 'C++', defaultRoles: [], order: 7 },
  { slug: 'sql-db', name: 'SQL & CSDL', defaultRoles: ['backend', 'fullstack', 'devops'], order: 8 },
  { slug: 'nodejs-rest-api', name: 'Node.js/REST API', defaultRoles: ['backend', 'fullstack'], order: 9 },
  { slug: 'git', name: 'Git', defaultRoles: ['mobile', 'devops'], order: 10 },
  { slug: 'docker-cicd', name: 'Docker & CI/CD', defaultRoles: ['devops'], order: 11 },
  { slug: 'oop-dsa', name: 'OOP & Cấu trúc dữ liệu', defaultRoles: ['backend', 'mobile'], order: 12 },
];

function sqlStr(val) {
  return `'${String(val).replace(/'/g, "''")}'`;
}

function sqlTextArray(arr) {
  return `ARRAY[${arr.map((x) => sqlStr(x)).join(', ')}]::text[]`;
}

function main() {
  const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json')).sort();
  const questions = files.flatMap((f) =>
    JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf8'))
  );

  const lines = [];
  lines.push('-- SPEC-13 V2 Idempotent Curated Skills & 240 Bilingual Question Bank Seed');
  lines.push('-- Safe to re-run (ON CONFLICT DO UPDATE / DO NOTHING). Never deletes V1 questions.');
  lines.push('');

  // 1. Upsert 12 curated skills
  lines.push('-- 1. Upsert 12 curated skills');
  for (const s of SKILLS) {
    lines.push(
      `INSERT INTO public.skills (slug, name, default_roles, display_order, is_active)` +
        ` VALUES (${sqlStr(s.slug)}, ${sqlStr(s.name)}, ${sqlTextArray(s.defaultRoles)}, ${s.order}, true)` +
        ` ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, default_roles = EXCLUDED.default_roles, display_order = EXCLUDED.display_order, is_active = true;`
    );
  }
  lines.push('');

  // 2. Map existing 120 V1 questions into question_skills without modifying/deleting them
  lines.push('-- 2. Map existing 120 V1 curated questions to V2 skills (preserves all V1 rows)');
  const v1TopicMappings = [
    ['Cơ sở dữ liệu (SQL, Indexing, Transaction)', 'sql-db'],
    ['HTTP/REST API & Authentication/Authorization', 'nodejs-rest-api'],
    ['Kiến trúc & Bất đồng bộ cơ bản', 'nodejs-rest-api'],
    ['Xử lý lỗi & Bảo mật API', 'nodejs-rest-api'],
    ['Luồng dữ liệu FE–BE & REST/Auth', 'nodejs-rest-api'],
    ['HTML/CSS & Responsive', 'html-css'],
    ['Hiệu năng & Bảo mật web cơ bản', 'html-css'],
    ['JavaScript/TypeScript cốt lõi', 'javascript-typescript'],
    ['React (State, Lifecycle, Hooks)', 'react'],
    ['State & Caching cơ bản', 'react'],
    ['Cơ sở dữ liệu & tích hợp API', 'sql-db'],
    ['Cơ sở dữ liệu & tích hợp API', 'nodejs-rest-api'],
    ['Debug & Deploy thực tế', 'docker-cicd'],
    ['Debug & Deploy thực tế', 'git'],
  ];
  for (const [topic, skillSlug] of v1TopicMappings) {
    lines.push(
      `INSERT INTO public.question_skills (question_id, skill_id)` +
        ` SELECT q.id, s.id FROM public.questions q JOIN public.skills s ON s.slug = ${sqlStr(skillSlug)}` +
        ` WHERE q.source = 'curated' AND q.topic = ${sqlStr(topic)}` +
        ` ON CONFLICT (question_id, skill_id) DO NOTHING;`
    );
  }
  lines.push('');

  // 3. Upsert 240 V2 bilingual questions + server-only key_points/hints/sample_answers + question_skills link
  lines.push(`-- 3. Upsert ${questions.length} V2 bilingual curated questions`);
  for (const q of questions) {
    lines.push(
      `INSERT INTO public.questions (slug, role, level, topic, prompt_text, prompt_vi, prompt_en, source, is_active)` +
        ` VALUES (${sqlStr(q.slug)}, ${sqlStr(q.role)}, ${sqlStr(q.level)}, ${sqlStr(q.topic)}, ${sqlStr(q.promptVi)}, ${sqlStr(q.promptVi)}, ${sqlStr(q.promptEn)}, 'curated', true)` +
        ` ON CONFLICT (slug) DO UPDATE SET role = EXCLUDED.role, level = EXCLUDED.level, topic = EXCLUDED.topic, prompt_text = EXCLUDED.prompt_text, prompt_vi = EXCLUDED.prompt_vi, prompt_en = EXCLUDED.prompt_en, source = 'curated', is_active = true;`
    );
    lines.push(
      `INSERT INTO public.question_key_points (question_id, key_points, key_points_vi, key_points_en, hint_vi, hint_en, sample_answer_vi, sample_answer_en)` +
        ` SELECT q.id, ${sqlTextArray(q.keyPointsVi)}, ${sqlTextArray(q.keyPointsVi)}, ${sqlTextArray(q.keyPointsEn)}, ${sqlStr(q.hintVi)}, ${sqlStr(q.hintEn)}, ${sqlStr(q.sampleAnswerVi)}, ${sqlStr(q.sampleAnswerEn)}` +
        ` FROM public.questions q WHERE q.slug = ${sqlStr(q.slug)}` +
        ` ON CONFLICT (question_id) DO UPDATE SET key_points = EXCLUDED.key_points, key_points_vi = EXCLUDED.key_points_vi, key_points_en = EXCLUDED.key_points_en, hint_vi = EXCLUDED.hint_vi, hint_en = EXCLUDED.hint_en, sample_answer_vi = EXCLUDED.sample_answer_vi, sample_answer_en = EXCLUDED.sample_answer_en, updated_at = now();`
    );
    lines.push(
      `INSERT INTO public.question_skills (question_id, skill_id)` +
        ` SELECT q.id, s.id FROM public.questions q JOIN public.skills s ON s.slug = ${sqlStr(q.skillSlug)}` +
        ` WHERE q.slug = ${sqlStr(q.slug)}` +
        ` ON CONFLICT (question_id, skill_id) DO NOTHING;`
    );
  }
  lines.push('');

  fs.writeFileSync(OUT_SQL, lines.join('\n'), 'utf8');
  console.log(`Generated ${OUT_SQL} with ${SKILLS.length} skills and ${questions.length} bilingual V2 questions.`);
}

main();
