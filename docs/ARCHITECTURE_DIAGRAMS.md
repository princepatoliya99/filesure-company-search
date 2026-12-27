# Architecture Diagrams

## FileSure Company Search

**Document version:** 1.0  
**Date:** 27 December 2026  
**Related documents:** `PRD.md`, `SRS.md`, `BUILD_PLAN.md`

This document explains the system visually. The PNG diagrams are presentation-ready. The Mermaid source under each diagram is kept so the architecture can be edited in the GitHub repository without redrawing images from scratch.

---

## Architecture in one paragraph

FileSure Company Search is a public static web application. The supplied 600-company dataset is validated and bundled with the site. Search, filtering, ranking, and CSV generation happen in the browser. There is no backend, database, account system, tracking, or runtime API because none of them would improve this assignment; they would only add cost, latency, and failure modes. The important architectural boundary is between the presentation layer and a pure, testable search core.

---

## 1. System context and deployment

![System context and deployment](diagrams/01-system-context-deployment.png)

### What this shows

- Users open one public HTTPS page; no sign-in is required.
- The static host serves HTML, CSS, JavaScript, and the bundled dataset.
- The browser performs search and CSV generation locally.
- GitHub holds the source, tests, documents, and AI-chat exports.
- A backend, database, authentication, and tracking are deliberately absent.

### Why this is the right size

Six hundred records are small enough to search instantly in memory. A server would not make the search more correct. It would introduce deployment secrets, cold starts, API errors, and another system to explain in the live round. The static design is therefore a product decision, not a shortcut.

```mermaid
flowchart LR
    U[Users: CAs, lawyers, business owners, evaluators] -->|open and search| B[Browser application]
    H[Static host: Vercel, Netlify, or GitHub Pages] -->|serves public page| B
    D[Bundled validated dataset: 600 companies] -->|loaded locally| B
    G[GitHub repository: code, tests, docs, ai-chats] -->|build and deploy| H
```

---

## 2. Application component architecture

![Application component architecture](diagrams/02-component-architecture.png)

### Component responsibilities

| Layer | Responsibility | Must not do |
|---|---|---|
| Presentation | Render search, filters, result cards, states, and download actions | Contain ranking rules |
| Application state | Hold query, filters, result count, visible batch, and URL state | Duplicate search scoring |
| Data layer | Load and validate `companies.csv`; expose typed records and filter options | Invent or silently repair company facts |
| Search core | Normalise, score, rank, filter, explain matches, and suggest alternatives | Depend on React or the DOM |
| Quality layer | Verify data, search rules, user flows, accessibility, and deployment | Replace manual judgement |

### Key boundary

The search core is pure: given companies, a query, and filters, it returns ranked matches with reasons. That makes the most important behaviour unit-testable and easy to change live if FileSure asks for a modification in the next round.

```mermaid
flowchart TB
    UI[Presentation layer] --> STATE[Application state]
    STATE --> CORE[Pure search core]
    DATA[Data layer: CSV loader and validator] --> CORE
    DATA --> STATE
    CORE --> OUT[Ranked cards, match reasons, CSV]
    TESTS[Quality layer: tests and checks] -. verifies .-> CORE
    TESTS -. verifies .-> UI
```

---

## 3. Search data flow

![Search data flow](diagrams/03-search-data-flow.png)

### Flow explanation

1. The user types a name, former name, or company number.
2. The query is normalised for case, punctuation, legal suffixes, and company-number separators.
3. Every company is scored against current name, former name, and company number.
4. Weak matches below the threshold are removed to avoid false confidence.
5. State and status filters are applied without changing relative relevance order.
6. Results are ranked by tier, score, and deterministic tie-breakers.
7. The UI renders cards and match reasons; CSV export uses the complete result set.

If nothing passes the threshold, the product does not invent a result. It shows a no-result state with recovery guidance and, where justified, a clickable suggestion.

```mermaid
flowchart LR
    A[Input] --> B[Normalise]
    B --> C[Score current name, former name, company number]
    C --> D{Passes threshold?}
    D -->|yes| E[Apply state and status filters]
    E --> F[Rank deterministically]
    F --> G[Render cards and enable CSV]
    D -->|no| H[No-result guidance and suggestion]
```

---

## 4. Relevance ranking decision flow

![Relevance ranking decision flow](diagrams/04-ranking-decision-flow.png)

### Ranking principle

Exact identity evidence always beats approximate similarity:

1. Exact company number
2. Exact current name
3. Exact former name
4. Partial company number
5. Token and prefix name matches
6. Fuzzy spelling matches within strict limits

This ordering protects the user from the most dangerous search failure: a plausible but wrong company presented as if it were the right one. Fuzzy results are labelled “Similar spelling”. Former-name results are labelled “Matched former name”.

```mermaid
flowchart TD
    A[Query] --> B{Exact company number?}
    B -->|yes| R1[Tier 1 result]
    B -->|no| C{Exact current name?}
    C -->|yes| R2[Tier 2 results]
    C -->|no| D{Exact former name?}
    D -->|yes| R3[Tier 3 result with former-name label]
    D -->|no| E{Partial company number?}
    E -->|yes| R4[Tier 4 result]
    E -->|no| F{Token or prefix match?}
    F -->|yes| R5[Tiers 5-7 results]
    F -->|no| G{Fuzzy match within limits?}
    G -->|yes| R6[Tier 8 similar-spelling results]
    G -->|no| H[No-result state with suggestion]
```

---

## 5. User-interface state flow

![User-interface state flow](diagrams/05-ui-state-flow.png)

### State rules

- **Initial:** guided empty state with examples and full-list download; do not dump 600 unexplained cards.
- **Results:** count, ranked cards, match reasons, and current-results download.
- **Filtered results:** active filters and reset actions remain visible.
- **No results:** explain the failure and offer concrete recovery actions.
- **Invalid input:** symbols-only and very long inputs are handled safely.
- **Data error:** plain-language message and retry; never a blank page.

```mermaid
stateDiagram-v2
    [*] --> Initial
    Initial --> Results: search or filter
    Initial --> DataError: dataset fails to load
    DataError --> Initial: retry succeeds
    Results --> FilteredResults: apply state or status
    FilteredResults --> Initial: reset
    Results --> NoResults: no company passes threshold
    NoResults --> Results: choose suggestion or clear filters
    NoResults --> InvalidInput: symbols-only or unsafe input
    InvalidInput --> FilteredResults: clear input and keep filters
```

---

## 6. Build, verification, and submission pipeline

![Build, verification, and submission pipeline](diagrams/06-build-submission-pipeline.png)

### Gate rule

Do not move forward on a broken search core, inaccessible interface, private deployment, or incomplete AI-chat export. Fix the gate first; polish second.

This matters because FileSure gives the largest weight to AI steering. The pipeline creates visible evidence of steering: dataset inspection, explicit decisions, tests with real examples, corrections, deployment checks, unedited chat exports, and an unscripted explanation.

```mermaid
flowchart LR
    A[Foundation and data] --> B[Search core and unit tests]
    B --> C[Interface, states, filters, CSV]
    C --> D[Quality gate: mobile, keyboard, browser tests]
    D --> E[Deploy and public repository]
    E --> F[AI chats, video, final submission]
```

---

## 7. Proposed repository structure

```text
filesure-company-search/
├── ai-chats/
│   └── README.md                  # Export checklist; genuine chat exports added here
├── data/
│   └── companies.csv              # Supplied source dataset, unchanged
├── docs/
│   ├── PRD.md
│   ├── SRS.md
│   ├── ARCHITECTURE_DIAGRAMS.md
│   ├── BUILD_PLAN.md
│   └── diagrams/
│       ├── 01-system-context-deployment.png
│       ├── 02-component-architecture.png
│       ├── 03-search-data-flow.png
│       ├── 04-ranking-decision-flow.png
│       ├── 05-ui-state-flow.png
│       └── 06-build-submission-pipeline.png
├── public/
│   └── companies.csv              # Downloadable full list, if served as a static asset
├── src/
│   ├── components/
│   │   ├── SearchPanel.tsx
│   │   ├── FilterBar.tsx
│   │   ├── ResultCard.tsx
│   │   ├── EmptyState.tsx
│   │   └── DownloadActions.tsx
│   ├── data/
│   │   ├── companies.ts
│   │   └── validateCompanies.ts
│   ├── search/
│   │   ├── normalise.ts
│   │   ├── scoreCompany.ts
│   │   ├── searchCompanies.ts
│   │   ├── suggestions.ts
│   │   └── csv.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── styles.css
├── tests/
│   ├── data.test.ts
│   ├── search.test.ts
│   ├── csv.test.ts
│   └── search-flow.spec.ts
├── README.md
├── package.json
└── vite.config.ts
```

The exact file names may change during implementation, but the boundaries should not: data, search core, components, and tests remain separate.

---

## 8. Data contracts

### Company record

```ts
type Company = {
  companyNumber: string;
  name: string;
  oldName: string | null;
  state: string;
  incorporated: string; // ISO date: YYYY-MM-DD
  status: 'Active' | 'Amalgamated' | 'Strike Off' | 'Under Liquidation';
  paidUpCapitalInr: number;
};
```

### Search request

```ts
type SearchRequest = {
  query: string;
  state: string | null;
  status: Company['status'] | null;
};
```

### Search result

```ts
type SearchResult = {
  company: Company;
  tier: number;
  score: number;
  matchReason:
    | 'Exact company number'
    | 'Exact name match'
    | 'Matched former name'
    | 'Company number match'
    | 'Name match'
    | 'Similar spelling';
};
```

The numeric score is internal. Users see the match reason, not an unexplained relevance number.

---

## 9. Scaling path if this became production FileSure

The assignment architecture is intentionally small. If the dataset grew from 600 fictional records to the full Indian company registry, the design would change:

| Production pressure | Likely change |
|---|---|
| Millions of records | Server-side search index such as OpenSearch or Elasticsearch |
| Frequent data updates | Ingestion pipeline with validation, versioning, and freshness labels |
| Company profiles | Profile API and document storage |
| High traffic | CDN, caching, rate limiting, and observability |
| Personalisation | Accounts, saved companies, alerts, and privacy controls |
| Auditability | Search-result explanations and data-lineage records |

Those are future concerns. Adding them now would weaken the assignment by making the product harder to verify and explain.
