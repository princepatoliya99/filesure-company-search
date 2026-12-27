import { useEffect, useMemo, useRef, useState } from 'react';
import { ResultCard } from './components/ResultCard';
import {
  BuildingIcon,
  CheckIcon,
  DownloadIcon,
  SearchIcon,
  ShieldIcon,
  SparkleIcon,
  XIcon,
} from './components/Icons';
import { downloadCsv } from './search/csv';
import { hasMeaningfulSearchText, isLegalSuffixOnly } from './search/normalise';
import { getDidYouMean, getSearchSuggestions, searchCompanies } from './search/searchCompanies';
import type { Company, CompanyStatus, SearchSuggestion } from './types';

type DatasetModule = typeof import('./data/companies');
type ViewMode = 'grid' | 'list';
type RankingTab = 'exact' | 'former' | 'fuzzy';

const EXAMPLES = [
  'Manthan Logistics',
  'Manthn Logistcs',
  'Everline Foods Pvt Ltd',
  'U16488TG1997',
];

const RANKING_COPY: Record<RankingTab, { title: string; body: string; example: string }> = {
  exact: {
    title: 'Exact identity wins',
    body: 'A full company number ranks first, followed by an exact current legal name. Approximate matches never bury stronger identity evidence.',
    example: 'U16488TG1997PTC100685 → exactly one company',
  },
  former: {
    title: 'Former names stay traceable',
    body: 'Old names are searchable, including Pvt Ltd variations. The result shows the current legal name and labels the former-name match.',
    example: 'Everline Foods Pvt Ltd → Quillon Agro India Private Limited',
  },
  fuzzy: {
    title: 'Spelling help, with guardrails',
    body: 'Medium and long words can contain small spelling errors. Short words are not fuzzy-matched aggressively, and weak results are removed.',
    example: 'Manthn Logistcs → Manthan Logistics companies',
  },
};

function initialParam(name: string): string {
  return new URLSearchParams(window.location.search).get(name) ?? '';
}

export default function App() {
  const [dataset, setDataset] = useState<DatasetModule | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState(() => initialParam('q'));
  const [stateFilter, setStateFilter] = useState(() => initialParam('state'));
  const [statusFilter, setStatusFilter] = useState(() => initialParam('status'));
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [visibleCount, setVisibleCount] = useState(24);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [rankingTab, setRankingTab] = useState<RankingTab>('exact');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    import('./data/companies')
      .then((module) => {
        if (!cancelled) setDataset(module);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : 'The company dataset could not be loaded.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (stateFilter) params.set('state', stateFilter);
    if (statusFilter) params.set('status', statusFilter);
    const next = params.toString() ? `${window.location.pathname}?${params}` : window.location.pathname;
    window.history.replaceState(null, '', next);
  }, [query, stateFilter, statusFilter]);

  useEffect(() => {
    setVisibleCount(24);
    setActiveSuggestion(-1);
  }, [query, stateFilter, statusFilter]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.tagName === 'SELECT';
      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const companies = dataset?.companies ?? [];
  const effectiveQuery = query.slice(0, 160);
  const queryTooLong = query.length > 160;
  const invalidQuery =
    query.trim().length > 0 && (!hasMeaningfulSearchText(query) || isLegalSuffixOnly(query));
  const hasSearchOrFilters = Boolean(query.trim() || stateFilter || statusFilter);

  const results = useMemo(() => {
    if (!dataset || invalidQuery) return [];
    return searchCompanies(companies, {
      query: effectiveQuery,
      state: stateFilter || null,
      status: (statusFilter || null) as CompanyStatus | null,
    });
  }, [companies, dataset, effectiveQuery, invalidQuery, stateFilter, statusFilter]);

  const suggestions = useMemo(
    () => (dataset ? getSearchSuggestions(companies, effectiveQuery) : []),
    [companies, dataset, effectiveQuery],
  );

  const didYouMean = useMemo(() => {
    if (!dataset || !query.trim() || invalidQuery || results.length > 0) return null;
    return getDidYouMean(companies, effectiveQuery);
  }, [companies, dataset, effectiveQuery, invalidQuery, query, results.length]);

  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const company of companies) counts.set(company.status, (counts.get(company.status) ?? 0) + 1);
    return counts;
  }, [companies]);

  const visibleResults = results.slice(0, visibleCount);

  const resetAll = () => {
    setQuery('');
    setStateFilter('');
    setStatusFilter('');
    setSuggestionsOpen(false);
    searchInputRef.current?.focus();
  };

  const chooseSuggestion = (suggestion: SearchSuggestion) => {
    setQuery(suggestion.label);
    setSuggestionsOpen(false);
    setActiveSuggestion(-1);
    window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && suggestions.length > 0) {
      event.preventDefault();
      setSuggestionsOpen(true);
      setActiveSuggestion((current) => Math.min(current + 1, suggestions.length - 1));
    } else if (event.key === 'ArrowUp' && suggestions.length > 0) {
      event.preventDefault();
      setActiveSuggestion((current) => Math.max(current - 1, -1));
    } else if (event.key === 'Enter' && suggestionsOpen && activeSuggestion >= 0) {
      event.preventDefault();
      chooseSuggestion(suggestions[activeSuggestion]);
    } else if (event.key === 'Escape') {
      setSuggestionsOpen(false);
      setActiveSuggestion(-1);
    }
  };

  const copyCompanyNumber = async (companyNumber: string) => {
    try {
      await navigator.clipboard.writeText(companyNumber);
      setCopiedNumber(companyNumber);
      setToast(`Copied ${companyNumber}`);
      window.setTimeout(() => setCopiedNumber(null), 2200);
    } catch {
      setToast('Copy failed. Select the company number and copy it manually.');
    }
  };

  const downloadResults = () => {
    downloadCsv('filesure-search-results.csv', results.map((result) => result.company));
    setToast(`Downloaded ${results.length} ${results.length === 1 ? 'company' : 'companies'} as CSV`);
  };

  const downloadFullList = () => {
    downloadCsv('filesure-companies.csv', companies);
    setToast(`Downloaded the full list of ${companies.length} companies as CSV`);
  };

  const toggleExpanded = (companyNumber: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(companyNumber)) next.delete(companyNumber);
      else next.add(companyNumber);
      return next;
    });
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#top" aria-label="FileSure Company Search home">
          <span className="brand-mark"><BuildingIcon /></span>
          <span>
            <strong>FileSure</strong>
            <small>Company Search</small>
          </span>
        </a>
        <nav aria-label="Page sections">
          <a href="#search">Search</a>
          <a href="#ranking">How ranking works</a>
          <a href="#dataset">Dataset</a>
        </nav>
        <span className="header-badge"><ShieldIcon /> No sign-in</span>
      </header>

      <main id="top">
        <section className="hero" id="search">
          <div className="hero__glow hero__glow--one" aria-hidden="true" />
          <div className="hero__glow hero__glow--two" aria-hidden="true" />
          <div className="hero__content">
            <p className="eyebrow"><SparkleIcon /> Forgiving search. Exact identity.</p>
            <h1>Find the right company, even if the name is not exact.</h1>
            <p className="hero__lede">
              Search by current name, former name, or company number. Spelling mistakes, missing legal suffixes,
              and duplicate names are handled without hiding the evidence you need to tell companies apart.
            </p>

            <form
              className="search-panel"
              onSubmit={(event) => {
                event.preventDefault();
                setSuggestionsOpen(false);
                resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              <div className="search-field-wrap">
                <label htmlFor="company-search">Search by company name, former name, or company number</label>
                <div className="search-input-shell">
                  <SearchIcon className="search-input-icon" />
                  <input
                    ref={searchInputRef}
                    id="company-search"
                    type="search"
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setSuggestionsOpen(true);
                    }}
                    onFocus={() => setSuggestionsOpen(true)}
                    onBlur={() => window.setTimeout(() => setSuggestionsOpen(false), 140)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Try Manthn Logistcs or Everline Foods Pvt Ltd"
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={suggestionsOpen && suggestions.length > 0}
                    aria-controls="search-suggestions"
                    aria-activedescendant={activeSuggestion >= 0 ? `suggestion-${activeSuggestion}` : undefined}
                  />
                  {query && (
                    <button className="clear-query" type="button" onClick={() => setQuery('')} aria-label="Clear search">
                      <XIcon />
                    </button>
                  )}
                  <kbd aria-hidden="true">/</kbd>
                </div>

                {suggestionsOpen && suggestions.length > 0 && (
                  <ul className="suggestions" id="search-suggestions" role="listbox" aria-label="Search suggestions">
                    {suggestions.map((suggestion, index) => (
                      <li key={`${suggestion.kind}-${suggestion.label}`}>
                        <button
                          id={`suggestion-${index}`}
                          type="button"
                          role="option"
                          aria-selected={index === activeSuggestion}
                          className={index === activeSuggestion ? 'suggestion suggestion--active' : 'suggestion'}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => chooseSuggestion(suggestion)}
                        >
                          <span>{suggestion.label}</span>
                          <small>{suggestion.kind}</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="filter-grid">
                <div>
                  <label htmlFor="state-filter">State</label>
                  <select id="state-filter" value={stateFilter} onChange={(event) => setStateFilter(event.target.value)}>
                    <option value="">All states</option>
                    {(dataset?.stateOptions ?? []).map((state) => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="status-filter">Status</label>
                  <select id="status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                    <option value="">All statuses</option>
                    {(dataset?.statusOptions ?? []).map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <button className="search-submit" type="submit">
                  <SearchIcon /> Search companies
                </button>
              </div>

              <div className="example-row" aria-label="Example searches">
                <span>Try:</span>
                {EXAMPLES.map((example) => (
                  <button key={example} type="button" onClick={() => setQuery(example)}>
                    {example}
                  </button>
                ))}
              </div>

              {queryTooLong && (
                <p className="input-note" role="status">
                  That search is very long, so only the first 160 characters are being used.
                </p>
              )}
            </form>

            <div className="hero-stats" aria-label="Dataset summary">
              <div><strong>{dataset ? dataset.datasetStats.total : '600'}</strong><span>companies</span></div>
              <div><strong>{dataset ? dataset.datasetStats.formerNames : '90'}</strong><span>former names</span></div>
              <div><strong>{dataset ? dataset.datasetStats.uniqueNames : '424'}</strong><span>unique current names</span></div>
              <div><strong>{dataset ? dataset.datasetStats.states : '10'}</strong><span>states</span></div>
            </div>
          </div>
        </section>

        <section className="results-section" id="results" ref={resultsRef} aria-labelledby="results-heading">
          <div className="section-heading">
            <div>
              <p className="section-kicker">Company records</p>
              <h2 id="results-heading">
                {!dataset && !loadError
                  ? 'Loading companies…'
                  : loadError
                    ? 'Dataset unavailable'
                    : hasSearchOrFilters
                      ? `${results.length} ${results.length === 1 ? 'company' : 'companies'} found`
                      : 'Start with a name, former name, or number'}
              </h2>
              <p aria-live="polite">
                {hasSearchOrFilters && dataset
                  ? 'Exact identity matches are ranked before approximate spelling matches.'
                  : 'Duplicate names are kept separate and shown with company number, state, status, incorporation date, and paid-up capital.'}
              </p>
            </div>

            <div className="result-actions">
              <div className="view-toggle" aria-label="Result view">
                <button type="button" className={viewMode === 'grid' ? 'active' : ''} onClick={() => setViewMode('grid')} aria-pressed={viewMode === 'grid'}>
                  Grid
                </button>
                <button type="button" className={viewMode === 'list' ? 'active' : ''} onClick={() => setViewMode('list')} aria-pressed={viewMode === 'list'}>
                  List
                </button>
              </div>
              <button className="button button--secondary" type="button" onClick={downloadResults} disabled={!dataset || results.length === 0}>
                <DownloadIcon /> Download {results.length} {results.length === 1 ? 'result' : 'results'} (CSV)
              </button>
              <button className="button button--primary" type="button" onClick={downloadFullList} disabled={!dataset}>
                <DownloadIcon /> Download full list (CSV)
              </button>
            </div>
          </div>

          {(query.trim() || stateFilter || statusFilter) && (
            <div className="active-filters" aria-label="Active search and filters">
              {query.trim() && (
                <button type="button" onClick={() => setQuery('')}>
                  Search: “{query.trim().slice(0, 42)}{query.trim().length > 42 ? '…' : ''}” <XIcon />
                </button>
              )}
              {stateFilter && (
                <button type="button" onClick={() => setStateFilter('')}>
                  State: {stateFilter} <XIcon />
                </button>
              )}
              {statusFilter && (
                <button type="button" onClick={() => setStatusFilter('')}>
                  Status: {statusFilter} <XIcon />
                </button>
              )}
              <button className="reset-link" type="button" onClick={resetAll}>Reset all</button>
            </div>
          )}

          {loadError ? (
            <div className="state-panel state-panel--error" role="alert">
              <h3>We could not load the company list.</h3>
              <p>{loadError}</p>
              <button className="button button--primary" type="button" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </button>
            </div>
          ) : !dataset ? (
            <div className="loading-grid" aria-label="Loading company results">
              {[1, 2, 3, 4].map((item) => <div className="loading-card" key={item} />)}
            </div>
          ) : invalidQuery ? (
            <div className="state-panel">
              <p className="state-panel__icon"><SearchIcon /></p>
              <h3>Add a distinctive company word or number.</h3>
              <p>
                “Private Limited” alone does not identify a company. Try a name such as
                <button className="inline-example" type="button" onClick={() => setQuery('Manthan Logistics')}>Manthan Logistics</button>
                or search by company number.
              </p>
              <button className="button button--secondary" type="button" onClick={resetAll}>Clear search and filters</button>
            </div>
          ) : !hasSearchOrFilters ? (
            <div className="guided-empty">
              <article>
                <span>01</span>
                <h3>Remember only part of the name?</h3>
                <p>Search a distinctive fragment. Legal suffixes are optional.</p>
                <button type="button" onClick={() => setQuery('Manthan Logistics')}>Try Manthan Logistics</button>
              </article>
              <article>
                <span>02</span>
                <h3>Know the old name?</h3>
                <p>Former names are indexed and clearly labelled in the result.</p>
                <button type="button" onClick={() => setQuery('Everline Foods Pvt Ltd')}>Try Everline Foods Pvt Ltd</button>
              </article>
              <article>
                <span>03</span>
                <h3>Have a company number?</h3>
                <p>Full and partial numbers work, even in lower case.</p>
                <button type="button" onClick={() => setQuery('u16488tg1997')}>Try u16488tg1997</button>
              </article>
            </div>
          ) : results.length === 0 ? (
            <div className="state-panel">
              <p className="state-panel__icon"><SearchIcon /></p>
              <h3>No companies match your search.</h3>
              {didYouMean && (
                <p>
                  Did you mean{' '}
                  <button className="inline-example" type="button" onClick={() => setQuery(didYouMean)}>
                    {didYouMean}
                  </button>
                  ?
                </p>
              )}
              <ul className="recovery-list">
                <li>Check the spelling of the distinctive name words.</li>
                <li>Remove “Private Limited” and search the shorter name.</li>
                <li>Try a former name or a partial company number.</li>
                <li>Clear the state or status filter if one is selected.</li>
              </ul>
              <div className="state-panel__actions">
                {(stateFilter || statusFilter) && (
                  <button className="button button--secondary" type="button" onClick={() => { setStateFilter(''); setStatusFilter(''); }}>
                    Clear filters
                  </button>
                )}
                <button className="button button--primary" type="button" onClick={downloadFullList}>
                  <DownloadIcon /> Download full list (CSV)
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className={viewMode === 'grid' ? 'results-grid' : 'results-list'}>
                {visibleResults.map((result) => (
                  <ResultCard
                    key={result.company.companyNumber}
                    result={result}
                    query={effectiveQuery}
                    expanded={expanded.has(result.company.companyNumber)}
                    copied={copiedNumber === result.company.companyNumber}
                    onToggle={() => toggleExpanded(result.company.companyNumber)}
                    onCopy={copyCompanyNumber}
                  />
                ))}
              </div>

              {visibleCount < results.length && (
                <div className="show-more-wrap">
                  <p>Showing {visibleResults.length} of {results.length} companies. Downloads include all {results.length}.</p>
                  <button className="button button--secondary" type="button" onClick={() => setVisibleCount((count) => count + 24)}>
                    Show more companies
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        <section className="ranking-section" id="ranking" aria-labelledby="ranking-heading">
          <div className="section-heading">
            <div>
              <p className="section-kicker">Trust by design</p>
              <h2 id="ranking-heading">How ranking works</h2>
              <p>Search should be forgiving, but never vague about why a company appeared.</p>
            </div>
          </div>

          <div className="ranking-layout">
            <div className="ranking-tabs" role="tablist" aria-label="Ranking explanations">
              {(Object.keys(RANKING_COPY) as RankingTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={rankingTab === tab}
                  className={rankingTab === tab ? 'active' : ''}
                  onClick={() => setRankingTab(tab)}
                >
                  {tab === 'exact' ? 'Exact identity' : tab === 'former' ? 'Former names' : 'Spelling mistakes'}
                </button>
              ))}
            </div>
            <article className="ranking-card">
              <h3>{RANKING_COPY[rankingTab].title}</h3>
              <p>{RANKING_COPY[rankingTab].body}</p>
              <code>{RANKING_COPY[rankingTab].example}</code>
            </article>
            <ol className="tier-list" aria-label="Relevance order">
              <li><span>1</span> Exact company number</li>
              <li><span>2</span> Exact current name</li>
              <li><span>3</span> Exact former name</li>
              <li><span>4</span> Partial company number</li>
              <li><span>5–7</span> Token and prefix matches</li>
              <li><span>8</span> Similar spelling</li>
            </ol>
          </div>
        </section>

        <section className="dataset-section" id="dataset" aria-labelledby="dataset-heading">
          <div className="section-heading">
            <div>
              <p className="section-kicker">Dataset at a glance</p>
              <h2 id="dataset-heading">Built for duplicate names, not despite them</h2>
              <p>
                The supplied list contains 600 fictional companies but only 424 unique current names.
                That is why every result carries identity evidence instead of collapsing similar records.
              </p>
            </div>
            <button className="button button--primary" type="button" onClick={downloadFullList} disabled={!dataset}>
              <DownloadIcon /> Download all 600 companies
            </button>
          </div>

          <div className="status-bars">
            {(dataset?.statusOptions ?? []).map((status) => {
              const count = statusCounts.get(status) ?? 0;
              const percent = companies.length ? Math.round((count / companies.length) * 100) : 0;
              return (
                <button
                  key={status}
                  type="button"
                  className="status-bar"
                  onClick={() => {
                    setStatusFilter(status);
                    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                >
                  <span><strong>{status}</strong><small>{count} companies · {percent}%</small></span>
                  <span className="status-bar__track"><span style={{ width: `${percent}%` }} /></span>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <footer>
        <div className="brand brand--footer">
          <span className="brand-mark"><BuildingIcon /></span>
          <span><strong>FileSure</strong><small>Company Search</small></span>
        </div>
        <p>Demonstration dataset: 600 fictional companies supplied for this project. Search runs locally in your browser; queries are not collected.</p>
      </footer>

      {toast && (
        <div className="toast" role="status">
          <CheckIcon /> {toast}
        </div>
      )}
    </div>
  );
}
