import type { Article } from './types';

const CN_MAP: Record<string, number> = {
  零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 百: 100,
};

export function parseArticleQuery(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  const num = parseInt(s.replace(/[^\d]/g, ''), 10);
  if (!isNaN(num) && num >= 1 && num <= 308) return num;
  const m = s.match(/第?([一二三四五六七八九十百零]+)条?/);
  if (m) {
    const n = chineseToNumber(m[1]);
    if (n >= 1 && n <= 308) return n;
  }
  return null;
}

function chineseToNumber(s: string): number {
  let result = 0;
  let current = 0;
  for (const ch of s) {
    const n = CN_MAP[ch];
    if (n === undefined) continue;
    if (n === 10 || n === 100) {
      current = current === 0 ? 1 : current;
      result += current * n;
      current = 0;
    } else {
      current = current * 10 + n;
    }
  }
  return result + current;
}

export function searchArticles(articles: Article[], query: string): Article[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const num = parseArticleQuery(q);
  if (num !== null) {
    const exact = articles.find((a) => a.number === num);
    return exact ? [exact] : [];
  }
  return articles.filter(
    (a) =>
      a.content.toLowerCase().includes(q) ||
      a.title.includes(q) ||
      a.path.some((p) => p.includes(q)) ||
      a.keywords.some((k) => k.includes(q))
  );
}

export function highlightText(text: string, query: string): string {
  if (!query.trim()) return escapeHtml(text);
  const escaped = escapeHtml(text);
  const parts = query.trim().split(/\s+/).filter(Boolean);
  let result = escaped;
  for (const p of parts) {
    if (p.length < 2) continue;
    const re = new RegExp(`(${escapeRegExp(p)})`, 'gi');
    result = result.replace(re, '<mark>$1</mark>');
  }
  return result;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function formatPath(path: string[]): string {
  return path.filter(Boolean).join(' › ') || '第一编 总则';
}
