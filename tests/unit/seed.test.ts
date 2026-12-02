import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

interface SeedRow {
  slug: string;
  role: string;
  level: string;
  topic: string;
  promptText: string;
  keyPoints: string[];
}

const SQL = readFileSync(resolve(__dirname, '../../supabase/seed.sql'), 'utf8');

/** Đọc chuỗi SQL trong dấu nháy đơn ('' là dấu nháy được escape). */
function readSqlString(src: string, start: number): { value: string; end: number } {
  let i = start + 1;
  let value = '';
  while (i < src.length) {
    if (src[i] === "'") {
      if (src[i + 1] === "'") {
        value += "'";
        i += 2;
        continue;
      }
      return { value, end: i + 1 };
    }
    value += src[i];
    i += 1;
  }
  throw new Error('Chuỗi SQL không được đóng');
}

/** Tách các bộ (slug, role, level, topic, prompt_text, ARRAY[...]) trong khối VALUES. */
function parseSeedRows(sql: string): SeedRow[] {
  const body = sql.slice(sql.indexOf('VALUES'), sql.indexOf('upserted_questions AS'));
  const rows: SeedRow[] = [];
  const rowStart = /\(\s*'/g;
  let m: RegExpExecArray | null;
  while ((m = rowStart.exec(body)) !== null) {
    let cursor = m.index + m[0].length - 1;
    const fields: string[] = [];
    for (let f = 0; f < 5; f += 1) {
      const s = readSqlString(body, cursor);
      fields.push(s.value);
      cursor = body.indexOf("'", s.end);
      if (f < 4 && cursor === -1) throw new Error('Thiếu trường');
      if (f === 4) cursor = s.end;
    }
    const arrStart = body.indexOf('ARRAY[', cursor);
    const arrEnd = body.indexOf(']', arrStart);
    const keyPoints: string[] = [];
    let k = body.indexOf("'", arrStart);
    while (k !== -1 && k < arrEnd) {
      const s = readSqlString(body, k);
      keyPoints.push(s.value);
      k = body.indexOf("'", s.end);
    }
    const [slug, role, level, topic, promptText] = fields;
    rows.push({ slug, role, level, topic, promptText, keyPoints });
    rowStart.lastIndex = arrEnd;
  }
  return rows;
}

const rows = parseSeedRows(SQL);

describe('supabase/seed.sql — ngân hàng câu hỏi (AC-08)', () => {
  it('có ≥ 120 câu, slug duy nhất', () => {
    expect(rows.length).toBeGreaterThanOrEqual(120);
    expect(new Set(rows.map((r) => r.slug)).size).toBe(rows.length);
  });

  it('mỗi cặp Vị trí–Mức độ có ≥ 20 câu', () => {
    for (const role of ['frontend', 'backend', 'fullstack']) {
      for (const level of ['intern', 'fresher']) {
        const count = rows.filter((r) => r.role === role && r.level === level).length;
        expect(count, `${role}/${level}`).toBeGreaterThanOrEqual(20);
      }
    }
    expect(rows.every((r) => ['frontend', 'backend', 'fullstack'].includes(r.role))).toBe(true);
    expect(rows.every((r) => ['intern', 'fresher'].includes(r.level))).toBe(true);
  });

  it('mỗi câu có topic, đề bài đủ dài và ≥ 3 key_points không rỗng', () => {
    for (const r of rows) {
      expect(r.topic.trim().length, r.slug).toBeGreaterThan(0);
      expect(r.promptText.trim().length, r.slug).toBeGreaterThanOrEqual(30);
      expect(r.keyPoints.length, r.slug).toBeGreaterThanOrEqual(3);
      expect(r.keyPoints.every((k) => k.trim().length >= 10), r.slug).toBe(true);
    }
  });

  it('đề bài không trùng nhau và seed idempotent theo slug', () => {
    expect(new Set(rows.map((r) => r.promptText)).size).toBe(rows.length);
    expect(SQL).toMatch(/ON CONFLICT \(slug\) DO UPDATE/);
    expect(SQL).toMatch(/ON CONFLICT \(question_id\) DO UPDATE/);
  });
});
