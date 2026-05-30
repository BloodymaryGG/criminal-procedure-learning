import type { Article, CaseItem, KnowledgeItem, LawData } from './types';
import { formatPath } from './utils';

export type RelateMode = 'exact' | 'chapter' | 'keyword' | 'generated';

export interface RelateResult<T> {
  items: T[];
  mode: RelateMode;
  hint: string;
}

function getTocGroup(articleNumber: number, toc: LawData['toc']) {
  return toc.find((g) => g.articleIds.includes(articleNumber)) ?? null;
}

function scoreByProximity(current: number, ids: number[]): number {
  if (ids.includes(current)) return 100;
  let best = 0;
  for (const id of ids) {
    const dist = Math.abs(id - current);
    if (dist === 0) return 100;
    if (dist <= 3) best = Math.max(best, 80 - dist * 10);
    else if (dist <= 10) best = Math.max(best, 50 - dist);
    else if (dist <= 30) best = Math.max(best, 20 - dist / 2);
  }
  return best;
}

function sameChapter(a: Article, ids: number[], articles: Map<number, Article>): boolean {
  const ch = a.chapter || a.part;
  if (!ch) return false;
  return ids.some((id) => {
    const other = articles.get(id);
    return other && (other.chapter === ch || other.part === a.part);
  });
}

export function getRelatedKnowledge(
  current: number,
  article: Article | undefined,
  allKnowledge: KnowledgeItem[],
  law: LawData,
  articleMap: Map<number, Article>
): RelateResult<KnowledgeItem> {
  const tocGroup = getTocGroup(current, law.toc);
  const tocIds = new Set(tocGroup?.articleIds ?? []);

  const scored = allKnowledge
    .map((k) => {
      let score = scoreByProximity(current, k.articleIds);
      if (k.relatedCaseIds?.length) score += 2;
      if (score < 100 && tocGroup && k.articleIds.some((id) => tocIds.has(id))) {
        score = Math.max(score, 70);
      }
      if (article && score < 70 && sameChapter(article, k.articleIds, articleMap)) {
        score = Math.max(score, 65);
      }
      if (article && k.scope && article.path.some((p) => k.scope.includes(p) || p.includes(k.scope.replace(/\s/g, '')))) {
        score = Math.max(score, 60);
      }
      if (article?.keywords.length) {
        const text = `${k.title}${k.points.join('')}${k.memory}`;
        const kwHits = article.keywords.filter((kw) => text.includes(kw)).length;
        score = Math.max(score, kwHits * 15);
      }
      return { item: k, score };
    })
    .filter((x) => x.score >= 20)
    .sort((a, b) => b.score - a.score);

  const top = scored.slice(0, 4).map((x) => x.item);
  const bestScore = scored[0]?.score ?? 0;

  if (bestScore >= 100) {
    return {
      items: top.filter((k) => k.articleIds.includes(current)),
      mode: 'exact',
      hint: '与本条直接关联的知识点',
    };
  }
  if (top.length > 0) {
    return {
      items: top,
      mode: 'chapter',
      hint: tocGroup ? `本章参考 · ${tocGroup.label}` : '相关章节知识点',
    };
  }

  if (article) {
    return {
      items: [buildArticleInsight(article)],
      mode: 'generated',
      hint: '本条学习提示（可结合条文理解）',
    };
  }

  return { items: [], mode: 'generated', hint: '' };
}

export function getRelatedCases(
  current: number,
  article: Article | undefined,
  allCases: CaseItem[],
  law: LawData,
  articleMap: Map<number, Article>
): RelateResult<CaseItem> {
  const tocGroup = getTocGroup(current, law.toc);
  const tocIds = new Set(tocGroup?.articleIds ?? []);

  const scored = allCases
    .map((c) => {
      let score = scoreByProximity(current, c.articleIds);
      const linkHit = c.articleLinks?.some((l) => l.articleId === current);
      if (linkHit) score = Math.max(score, 98);
      if (score < 100 && tocGroup && c.articleIds.some((id) => tocIds.has(id))) {
        score = Math.max(score, 55);
      }
      if (article && sameChapter(article, c.articleIds, articleMap)) {
        score = Math.max(score, 50);
      }
      if (article) {
        const focus = `${c.focus}${c.summary}${c.facts ?? ''}`;
        if (focus.includes(`第${current}条`)) score = Math.max(score, 95);
        for (const kw of article.keywords) {
          if (focus.includes(kw)) score += 10;
        }
      }
      return { item: c, score };
    })
    .filter((x) => x.score >= 25)
    .sort((a, b) => b.score - a.score);

  const top = scored.slice(0, 5).map((x) => x.item);
  const hasExact = top.some((c) => c.articleIds.includes(current));

  if (hasExact) {
    return {
      items: top.filter((c) => c.articleIds.includes(current) || scoreByProximity(current, c.articleIds) >= 50),
      mode: 'exact',
      hint: '引用本条或相邻条文的案例',
    };
  }
  if (top.length > 0) {
    return {
      items: top,
      mode: 'chapter',
      hint: tocGroup ? `同章节参考案例 · ${tocGroup.label}` : '相关程序案例',
    };
  }

  return {
    items: [],
    mode: 'generated',
    hint: '本条暂无收录案例，建议查阅指导案例汇编',
  };
}

function buildArticleInsight(article: Article): KnowledgeItem {
  const lines = article.content.split('\n').filter(Boolean);
  const lead = lines[0] ?? '';
  const bullets: string[] = [];

  if (lead) bullets.push(lead.length > 160 ? `${lead.slice(0, 160)}…` : lead);
  if (lines.length > 1) {
    const subs = lines.filter((l) => /^（[一二三四五六七八九十\d]+）/.test(l)).slice(0, 3);
    subs.forEach((s) => bullets.push(s));
  }
  if (article.keywords.length) {
    bullets.push(`关键词：${article.keywords.join('、')}`);
  }

  return {
    id: `gen-${article.number}`,
    title: `${article.title} 要点`,
    scope: formatPath(article.path),
    articleIds: [article.number],
    points: bullets.length ? bullets : ['仔细阅读条文，注意主体、条件、程序与法律后果。'],
    memory: '结合上下条文理解；注意与前后条文的衔接适用',
    exam: '关注法定期间、有权机关、救济途径三类考点',
  };
}
