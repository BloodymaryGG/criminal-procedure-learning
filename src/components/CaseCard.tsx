import type { CaseItem, KnowledgeItem } from '../types';

interface Props {
  caseItem: CaseItem;
  currentArticle: number;
  knowledgeMap: Map<string, KnowledgeItem>;
  onGoToArticle: (n: number) => void;
  onGoToKnowledge?: (id: string) => void;
}

export default function CaseCard({
  caseItem: c,
  currentArticle,
  knowledgeMap,
  onGoToArticle,
}: Props) {
  const linksForCurrent = c.articleLinks.filter((l) => l.articleId === currentArticle);
  const linksOther = c.articleLinks.filter((l) => l.articleId !== currentArticle);

  return (
    <article className="card case-card">
      <span className="tag">{c.type}</span>
      <h3>{c.title}</h3>
      <div className="meta">
        {c.court} · {c.year}
      </div>
      <p className="case-summary">{c.summary}</p>

      <section className="case-section">
        <h4>基本案情</h4>
        <p>{c.facts}</p>
      </section>

      <section className="case-section">
        <h4>争议焦点</h4>
        <p>{c.dispute}</p>
      </section>

      <section className="case-section">
        <h4>诉讼进程</h4>
        <ol className="case-steps">
          {c.procedure.map((step) => (
            <li key={step.slice(0, 24)}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="case-section">
        <h4>裁判要旨</h4>
        <p>{c.ruling}</p>
      </section>

      {linksForCurrent.length > 0 && (
        <section className="case-section case-section-highlight">
          <h4>与本条（第{currentArticle}条）的关联</h4>
          <ul className="article-link-list">
            {linksForCurrent.map((l) => (
              <li key={l.articleId}>
                <button type="button" className="link-btn current" onClick={() => onGoToArticle(l.articleId)}>
                  第{l.articleId}条
                </button>
                <span>{l.label}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {linksOther.length > 0 && (
        <section className="case-section">
          <h4>相关法条适用</h4>
          <ul className="article-link-list">
            {linksOther.map((l) => (
              <li key={l.articleId}>
                <button type="button" className="link-btn" onClick={() => onGoToArticle(l.articleId)}>
                  第{l.articleId}条
                </button>
                <span>{l.label}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="case-section">
        <h4>学习启示</h4>
        <ul className="lesson-list">
          {c.lessons.map((lesson) => (
            <li key={lesson.slice(0, 24)}>{lesson}</li>
          ))}
        </ul>
      </section>

      {c.knowledgeIds.length > 0 && (
        <section className="case-section">
          <h4>对应知识点</h4>
          <div className="knowledge-tags">
            {c.knowledgeIds.map((kid) => {
              const k = knowledgeMap.get(kid);
              return (
                <span key={kid} className="k-tag" title={k?.scope}>
                  {k?.title ?? kid}
                </span>
              );
            })}
          </div>
        </section>
      )}
    </article>
  );
}
