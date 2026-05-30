export interface Article {
  id: number;
  number: number;
  title: string;
  part: string;
  chapter: string;
  section: string;
  content: string;
  path: string[];
  keywords: string[];
}

export interface LawData {
  version: string;
  total: number;
  toc: { label: string; articleIds: number[] }[];
  articles: Article[];
}

export interface CaseArticleLink {
  articleId: number;
  label: string;
}

export interface CaseItem {
  id: string;
  title: string;
  court: string;
  year: string;
  type: '指导案例' | '典型案例' | '公报案例' | '教学示例';
  summary: string;
  focus: string;
  articleIds: number[];
  knowledgeIds: string[];
  facts: string;
  dispute: string;
  procedure: string[];
  ruling: string;
  lessons: string[];
  articleLinks: CaseArticleLink[];
}

export interface KnowledgeItem {
  id: string;
  title: string;
  scope: string;
  articleIds: number[];
  points: string[];
  memory: string;
  exam?: string;
  relatedCaseIds?: string[];
}
