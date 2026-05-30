import { useCallback, useEffect, useMemo, useState } from 'react';
import lawData from './data/articles.json';
import casesData from './data/cases.json';
import knowledgeData from './data/knowledge.json';
import type { Article, CaseItem, KnowledgeItem, LawData } from './types';
import CaseCard from './components/CaseCard';
import { getRelatedCases, getRelatedKnowledge } from './relate';
import { formatPath, highlightText, parseArticleQuery, searchArticles } from './utils';
import './App.css';

const law = lawData as LawData;
const cases = casesData as CaseItem[];
const knowledge = knowledgeData as KnowledgeItem[];

const articleMap = new Map(law.articles.map((a) => [a.number, a]));
const knowledgeMap = new Map(knowledge.map((k) => [k.id, k]));
const caseMap = new Map(cases.map((c) => [c.id, c]));

function casesForKnowledge(k: KnowledgeItem): CaseItem[] {
  if (!k.relatedCaseIds?.length) return [];
  return k.relatedCaseIds.map((id) => caseMap.get(id)).filter((c): c is CaseItem => !!c);
}

function getArticle(num: number): Article | undefined {
  return articleMap.get(num);
}

type MobileView = 'article' | 'toc' | 'extra';

export default function App() {
  const [current, setCurrent] = useState(1);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<'toc' | 'jump'>('toc');
  const [panelTab, setPanelTab] = useState<'knowledge' | 'cases'>('knowledge');
  const [jumpInput, setJumpInput] = useState('');
  const [mobileView, setMobileView] = useState<MobileView>('article');

  const article = getArticle(current);

  const syncHash = useCallback((num: number) => {
    window.history.replaceState(null, '', `#第${num}条`);
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    const num = parseArticleQuery(decodeURIComponent(hash.replace('#', '')));
    if (num !== null && getArticle(num)) {
      setCurrent(num);
    }
  }, []);

  const goTo = useCallback(
    (num: number) => {
      if (!getArticle(num)) return;
      setCurrent(num);
      syncHash(num);
      setSearchOpen(false);
      setSearch('');
      setMobileView('article');
    },
    [syncHash]
  );

  const searchResults = useMemo(() => {
    if (!search.trim()) return [];
    return searchArticles(law.articles, search).slice(0, 12);
  }, [search]);

  const knowledgeResult = useMemo(
    () => getRelatedKnowledge(current, article, knowledge, law, articleMap),
    [current, article]
  );

  const casesResult = useMemo(
    () => getRelatedCases(current, article, cases, law, articleMap),
    [current, article]
  );

  const panelKnowledge = knowledgeResult.items;
  const panelCases = casesResult.items;

  const linkedCasesFromKnowledge = useMemo(() => {
    const ids = new Set<string>();
    panelKnowledge.forEach((k) => k.relatedCaseIds?.forEach((id) => ids.add(id)));
    return [...ids].map((id) => caseMap.get(id)).filter((c): c is CaseItem => !!c);
  }, [panelKnowledge]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseArticleQuery(search);
    if (num !== null) {
      goTo(num);
      return;
    }
    if (searchResults.length > 0) goTo(searchResults[0].number);
  };

  const handleJump = () => {
    const num = parseArticleQuery(jumpInput);
    if (num !== null) goTo(num);
  };

  const contentHtml = article
    ? highlightText(article.content, search.length >= 2 ? search : '')
    : '';

  const extraCount = panelKnowledge.length + panelCases.length;

  return (
    <div className="app">
      <header className="header">
        <div className="header-brand">
          <h1>刑诉学习</h1>
          <span className="badge">{law.version} · {law.total} 条</span>
        </div>
        <form className="search-wrap" onSubmit={handleSearchSubmit}>
          <span className="icon" aria-hidden>🔍</span>
          <input
            type="search"
            placeholder="条号或关键词…"
            className="search-input"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 200)}
          />
          {searchOpen && searchResults.length > 0 && (
            <div className="search-results">
              {searchResults.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onMouseDown={() => goTo(a.number)}
                >
                  {a.title}
                  <div className="snippet">{a.content.slice(0, 60)}…</div>
                </button>
              ))}
            </div>
          )}
        </form>
        <span className="search-hint">支持精准定位到条</span>
      </header>

      <aside className={`sidebar ${mobileView === 'toc' ? 'mobile-active' : ''}`}>
        <div className="sidebar-tabs">
          <button
            type="button"
            className={sidebarTab === 'toc' ? 'active' : ''}
            onClick={() => setSidebarTab('toc')}
          >
            目录
          </button>
          <button
            type="button"
            className={sidebarTab === 'jump' ? 'active' : ''}
            onClick={() => setSidebarTab('jump')}
          >
            快速定位
          </button>
        </div>
        <div className="sidebar-scroll">
          {sidebarTab === 'toc' ? (
            law.toc.map((group) => (
              <div key={group.label} className="toc-group">
                <div className="toc-label">{group.label}</div>
                <div className="toc-articles">
                  {group.articleIds.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className={current === id ? 'active' : ''}
                      onClick={() => goTo(id)}
                      title={`第${id}条`}
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div style={{ padding: '0.5rem' }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                输入阿拉伯数字或中文条号，回车跳转
              </p>
              <input
                type="text"
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleJump()}
                placeholder="例如：128 或 第一百二十八条"
                style={{
                  width: '100%',
                  padding: '0.6rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                  color: 'var(--text)',
                  marginBottom: '0.5rem',
                }}
              />
              <button
                type="button"
                onClick={handleJump}
                style={{
                  width: '100%',
                  padding: '0.55rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'var(--accent)',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                跳转到法条
              </button>
              <div style={{ marginTop: '1rem' }}>
                <div className="toc-label">常考条文</div>
                <div className="toc-articles">
                  {[12, 15, 56, 81, 201, 237, 291].map((id) => (
                    <button key={id} type="button" onClick={() => goTo(id)}>
                      {id}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>

      <main className={`main ${mobileView === 'article' ? 'mobile-active' : ''}`}>
        {article ? (
          <>
            <div className="article-nav">
              <button type="button" disabled={current <= 1} onClick={() => goTo(current - 1)}>
                ← 上一条
              </button>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {current} / {law.total}
              </span>
              <button
                type="button"
                disabled={current >= law.total}
                onClick={() => goTo(current + 1)}
              >
                下一条 →
              </button>
            </div>
            <article className="article-body">
              <div className="article-path">{formatPath(article.path)}</div>
              <h2 className="article-title">{article.title}</h2>
              <div
                className="article-content"
                dangerouslySetInnerHTML={{ __html: contentHtml }}
              />
              {article.keywords.length > 0 && (
                <div className="article-keywords">
                  {article.keywords.map((k) => (
                    <span key={k} onClick={() => setSearch(k)} role="button" tabIndex={0}>
                      {k}
                    </span>
                  ))}
                </div>
              )}
            </article>
          </>
        ) : (
          <div className="empty-state">
            <h2>未找到该法条</h2>
            <p>请从左侧目录选择或搜索条号</p>
          </div>
        )}
      </main>

      <aside className={`panel ${mobileView === 'extra' ? 'mobile-active' : ''}`}>
        <div className="panel-tabs">
          <button
            type="button"
            className={panelTab === 'knowledge' ? 'active' : ''}
            onClick={() => setPanelTab('knowledge')}
          >
            知识点
            {panelKnowledge.length > 0 && ` (${panelKnowledge.length})`}
          </button>
          <button
            type="button"
            className={panelTab === 'cases' ? 'active' : ''}
            onClick={() => setPanelTab('cases')}
          >
            相关案例
            {panelCases.length > 0 && ` (${panelCases.length})`}
          </button>
        </div>
        <div className="panel-scroll" key={`panel-${current}-${panelTab}`}>
          {panelTab === 'knowledge' ? (
            <>
              <div className="panel-hint">
                <span className={`mode-tag mode-${knowledgeResult.mode}`}>
                  {knowledgeResult.mode === 'exact'
                    ? '直接关联'
                    : knowledgeResult.mode === 'chapter'
                      ? '章节参考'
                      : '本条生成'}
                </span>
                {knowledgeResult.hint}
              </div>
              {panelKnowledge.map((k) => {
                const kCases = casesForKnowledge(k);
                return (
                  <div key={`${current}-${k.id}`} className="card knowledge-card">
                    <h3>{k.title}</h3>
                    <div className="meta">{k.scope}</div>
                    <ul>
                      {k.points.map((p) => (
                        <li key={p.slice(0, 20)}>{p}</li>
                      ))}
                    </ul>
                    <div className="memory-box">记忆口诀：{k.memory}</div>
                    {k.exam && <div className="exam-box">考试提示：{k.exam}</div>}
                    {kCases.length > 0 && (
                      <div className="knowledge-case-bridge">
                        <h4>配套案例</h4>
                        {kCases.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            className="case-bridge-btn"
                            onClick={() => {
                              setPanelTab('cases');
                              if (c.articleIds.includes(current)) return;
                              const target =
                                c.articleLinks.find((l) => k.articleIds.includes(l.articleId))?.articleId ??
                                c.articleIds.find((id) => k.articleIds.includes(id)) ??
                                c.articleIds[0];
                              if (target) goTo(target);
                            }}
                          >
                            <span className="case-bridge-title">{c.title}</span>
                            <span className="case-bridge-meta">{c.type} · {c.year}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="article-chips">
                      {k.articleIds.slice(0, 8).map((id) => (
                        <button key={id} type="button" className="chip" onClick={() => goTo(id)}>
                          第{id}条
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
              {linkedCasesFromKnowledge.length > 0 && (
                <div className="panel-subhint">
                  切换到「相关案例」查看完整案情、诉讼进程与法条对照
                </div>
              )}
            </>
          ) : (
            <>
              <div className="panel-hint">
                {panelCases.length > 0 ? (
                  <>
                    <span className={`mode-tag mode-${casesResult.mode}`}>
                      {casesResult.mode === 'exact' ? '直接关联' : '章节参考'}
                    </span>
                    {casesResult.hint}
                  </>
                ) : (
                  <span className="panel-empty">{casesResult.hint}</span>
                )}
              </div>
              {panelCases.map((c) => (
                <CaseCard
                  key={`${current}-${c.id}`}
                  caseItem={c}
                  currentArticle={current}
                  knowledgeMap={knowledgeMap}
                  onGoToArticle={goTo}
                />
              ))}
            </>
          )}
        </div>
      </aside>

      <nav className="bottom-nav" aria-label="主导航">
        <button
          type="button"
          className={mobileView === 'article' ? 'active' : ''}
          onClick={() => setMobileView('article')}
        >
          <span className="nav-icon" aria-hidden>📖</span>
          <span className="nav-label">法条</span>
        </button>
        <button
          type="button"
          className={mobileView === 'toc' ? 'active' : ''}
          onClick={() => setMobileView('toc')}
        >
          <span className="nav-icon" aria-hidden>📑</span>
          <span className="nav-label">目录</span>
        </button>
        <button
          type="button"
          className={mobileView === 'extra' ? 'active' : ''}
          onClick={() => setMobileView('extra')}
        >
          <span className="nav-icon" aria-hidden>💡</span>
          <span className="nav-label">学习</span>
          {extraCount > 0 && <span className="nav-badge">{extraCount > 9 ? '9+' : extraCount}</span>}
        </button>
      </nav>
    </div>
  );
}
