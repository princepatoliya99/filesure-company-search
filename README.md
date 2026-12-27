# FileSure Company Search

A public, mobile-friendly company-search page built for the FileSure AI Builder Intern take-home project.

Search 600 fictional Indian companies by **current name**, **former name**, or **company number** — even with spelling mistakes, missing legal suffixes, or duplicate names.

![FileSure Company Search](docs/screenshots/desktop-home.png)

## Live link

Deployment is intentionally left as the final public step. After deploying to Vercel, Netlify, or GitHub Pages, replace this section with the public URL and verify it in an incognito window.

## What it does

- Unified search across current name, former name, and company number
- Typo-tolerant search with conservative fuzzy thresholds
- Legal-suffix normalisation: `Pvt` = `Private`, `Ltd` = `Limited`
- Exact identity matches ranked before approximate matches
- Match explanations such as “Exact name match”, “Matched former name”, and “Similar spelling”
- Duplicate names kept separate with company number, state, status, incorporation date, former name, and paid-up capital
- State and status filters
- Autocomplete suggestions with keyboard navigation
- Guided empty state, invalid-input state, and no-result recovery with “Did you mean…?”
- Grid/list result views and expandable identity details
- Copy-company-number action
- Download current results as CSV
- Download the full 600-company list as CSV
- Shareable URL state for query, state, and status
- Responsive, keyboard-accessible interface with reduced-motion support
- No sign-in, backend, database, analytics, or tracking

## Try these searches

| Search | What it proves |
|---|---|
| `Manthan Logistics Private Limited` | Five exact-name companies appear first, followed by near-twins |
| `Manthn Logistcs` | Spelling mistakes still find the intended companies |
| `Everline Foods Pvt Ltd` | Former-name search returns Quillon Agro India Private Limited |
| `U16488TG1997PTC100685` | Full company-number search returns exactly one company |
| `u16488tg1997` | Partial, lower-case company-number search works |
| `zzzzqqqq` | Clear no-result state with recovery guidance |

## Architecture

The app is a static React + TypeScript + Vite site. The supplied dataset is validated and bundled with the page; search, filtering, ranking, and CSV generation happen in the browser.

```text
data/companies.csv
        │
        ▼
Data loader + validator ──► typed Company records
        │
        ▼
Pure search core ──► ranked matches + match reasons
        │
        ▼
React UI ──► result cards, filters, states, CSV downloads
```

Important boundaries:

- `src/data/companies.ts` parses and validates the dataset.
- `src/search/searchCompanies.ts` contains normalisation, scoring, ranking, filters, and suggestions.
- `src/search/csv.ts` serialises downloads safely for spreadsheets.
- `src/components/` contains presentation components.
- `tests/` verifies data integrity, search behaviour, and CSV export.

See:

- [PRD](docs/PRD.md)
- [SRS](docs/SRS.md)
- [Architecture diagrams](docs/ARCHITECTURE_DIAGRAMS.md)
- [Build plan](docs/BUILD_PLAN.md)

## Search ranking

Results are ranked by relevance tier:

1. Exact company number
2. Exact current name
3. Exact former name
4. Partial company number
5. Token and prefix name matches
6. Similar-spelling matches

Fuzzy matching uses bounded Damerau–Levenshtein distance:

- 1–3 character words: no fuzzy edits
- 4–6 character words: one edit
- 7+ character words: up to two edits

Generic words and legal suffixes carry less weight than distinctive name words. A multi-word search must account for every distinctive word, which prevents plausible-looking false positives.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, normally `http://127.0.0.1:5173/`.

## Test and build

```bash
npm test
npm run build
npm run preview
```

Current verification:

- 18 automated tests passing
- TypeScript production build passing
- Desktop and mobile screenshots checked
- Representative exact, former-name, company-number, misspelling, filter, and CSV cases covered by tests

## Dataset

The source dataset is `data/companies.csv`, supplied with the assignment. It contains 600 fictional companies with:

- `company_number`
- `name`
- `old_name`
- `state`
- `incorporated`
- `status`
- `paid_up_capital_inr`

Dataset observations that shaped the design:

- Only 424 unique current names across 600 records
- 132 current names repeat; some appear five times
- 90 records have a former name
- 10 states and 4 statuses are represented
- Every company number is unique

The page discloses in the footer that the dataset is fictional. No company fact is invented beyond the supplied CSV.

## Decisions and trade-offs

| Decision | Reason |
|---|---|
| Static site, no backend | 600 records can be searched instantly in the browser; a server would add failure modes without improving correctness |
| Custom search core | Ranking must be explainable, testable, and changeable in a live interview |
| One unified search box | Users should not need to know whether they remember a current name, former name, or number |
| Duplicate names always separate | Collapsing duplicates would hide the ambiguity the product must resolve |
| Match reasons on every card | Users can judge exact, former-name, and approximate results |
| Both CSV downloads | Current-results export supports workflows; full-list export satisfies the brief literally |
| No analytics | The assignment does not need tracking; privacy and simplicity win |

## AI use and submission artefacts

AI tools were used as required by the brief. Before final submission:

- [ ] Deploy the page to a free public host
- [ ] Push the public GitHub repository
- [ ] Add every genuine, unedited AI conversation as Markdown in `ai-chats/`
- [ ] Verify each AI-chat export opens and contains the candidate's messages in full
- [ ] Record the approximately five-minute unscripted video
- [ ] Submit live link, repository, AI chats, and video before the deadline

## Limitations

- The dataset is fictional and fixed for the assignment.
- There are no company-profile, director, financial, filing, or document pages.
- Search is client-side because the dataset is small; a production registry would need a server-side search index, ingestion pipeline, freshness labels, and observability.
