/**
 * 从法条源文本解析刑事诉讼法全部条文
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = process.argv[2] || path.join(__dirname, '../../law-source.txt');
const OUT = path.join(__dirname, '../src/data/articles.json');

const CN_NUM = {
  零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
  十: 10, 百: 100, 千: 1000,
};

function cnToInt(s) {
  if (!s) return 0;
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  let result = 0;
  let current = 0;
  for (const ch of s) {
    const n = CN_NUM[ch];
    if (n === undefined) continue;
    if (n === 10 || n === 100 || n === 1000) {
      current = current === 0 ? 1 : current;
      result += current * n;
      current = 0;
    } else {
      current = current * 10 + n;
    }
  }
  return result + current;
}

function parseArticleNum(line) {
  const m = line.match(/^第([一二三四五六七八九十百零\d]+)\s*条\s*(.*)/);
  if (!m) return null;
  return { num: cnToInt(m[1]), rest: m[2] || '' };
}

const HIER_PATTERNS = [
  { type: 'part', re: /^第([一二三四五六七八九十]+)编\s+(.+)$/ },
  { type: 'chapter', re: /^第([一二三四五六七八九十]+)章\s+(.+)$/ },
  { type: 'section', re: /^第([一二三四五六七八九十]+)节\s+(.+)$/ },
];

function main() {
  const raw = fs.readFileSync(SOURCE, 'utf8');
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  let startIdx = lines.findIndex((l) => /^第一条/.test(l));
  if (startIdx < 0) startIdx = lines.findIndex((l) => l.includes('第一条'));
  const lastArtIdx = lines.findIndex((l) => /^第三百零八条/.test(l));
  let sliceEnd = lines.length;
  if (lastArtIdx >= 0) {
    for (let i = lastArtIdx + 1; i < lines.length; i++) {
      if (/^版权声明|^##|很赞哦/.test(lines[i])) {
        sliceEnd = i;
        break;
      }
    }
  }
  const slice = lines.slice(startIdx, sliceEnd);

  const hierarchy = { part: '', chapter: '', section: '' };
  const articles = [];
  let current = null;

  const flush = () => {
    if (!current) return;
    current.content = current.content.trim();
    current.keywords = extractKeywords(current.content);
    articles.push(current);
    current = null;
  };

  for (const line of slice) {
    for (const { type, re } of HIER_PATTERNS) {
      const hm = line.match(re);
      if (hm) {
        flush();
        hierarchy[type] = `第${hm[1]}${type === 'part' ? '编' : type === 'chapter' ? '章' : '节'} ${hm[2]}`;
        if (type === 'part') {
          hierarchy.chapter = '';
          hierarchy.section = '';
        } else if (type === 'chapter') hierarchy.section = '';
        continue;
      }
    }

    const art = parseArticleNum(line);
    if (art) {
      flush();
      current = {
        id: art.num,
        number: art.num,
        title: `第${toCn(art.num)}条`,
        part: hierarchy.part,
        chapter: hierarchy.chapter,
        section: hierarchy.section,
        content: art.rest,
        path: [hierarchy.part, hierarchy.chapter, hierarchy.section].filter(Boolean),
      };
      continue;
    }

    if (line === '附 则' || line === '附则') {
      flush();
      continue;
    }

    if (current && !line.startsWith('版权声明') && !line.startsWith('##')) {
      current.content += (current.content ? '\n' : '') + line;
    }
  }
  flush();

  const toc = buildToc(articles);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(
    OUT,
    JSON.stringify({ version: '2018修正', total: articles.length, toc, articles }, null, 0)
  );
  console.log(`Parsed ${articles.length} articles -> ${OUT}`);
}

function toCn(n) {
  const digits = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (n < 10) return digits[n];
  if (n === 10) return '十';
  if (n < 20) return '十' + digits[n % 10];
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    return digits[tens] + '十' + (ones ? digits[ones] : '');
  }
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rest = n % 100;
    let s = digits[hundreds] + '百';
    if (rest === 0) return s;
    if (rest < 10) return s + '零' + digits[rest];
    return s + toCn(rest).replace(/^一十/, '十');
  }
  return String(n);
}

function extractKeywords(text) {
  const terms = [
    '管辖', '回避', '辩护', '证据', '取保候审', '监视居住', '逮捕', '拘留',
    '起诉', '审判', '上诉', '抗诉', '死刑', '执行', '未成年人', '和解',
    '缺席审判', '强制医疗', '认罪认罚', '非法证据', '证人', '鉴定',
  ];
  return terms.filter((t) => text.includes(t));
}

function buildToc(articles) {
  const map = new Map();
  for (const a of articles) {
    const key = a.path.join(' > ') || '未分类';
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(a.id);
  }
  return [...map.entries()].map(([label, ids]) => ({ label, articleIds: ids }));
}

main();
