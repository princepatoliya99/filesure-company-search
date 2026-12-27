# Software Requirements Specification (SRS)

## FileSure Company Search

**Product:** Public company-search page for FileSure  
**Assignment:** FileSure AI Builder Intern take-home project  
**Dataset:** 600 fictional Indian companies and LLPs supplied in `companies.csv`  
**Document version:** 1.0  
**Date:** 27 December 2026  
**Submission deadline:** 30 December 2026, 11:59 PM IST  
**Related document:** `PRD.md`

---

## 1. Introduction

### 1.1 Purpose

This Software Requirements Specification defines the functional, data, interface, quality, architecture, and verification requirements for the FileSure Company Search page.

The system allows a public user to search 600 fictional company records by current name, former name, or company number; tolerate ordinary spelling mistakes; filter by state and status; distinguish similar companies; recover from no-result searches; and download company data as CSV.

This SRS is the build contract. The PRD explains why the product should exist and what user value it must create. This SRS defines what the software must do and how correctness will be checked.

### 1.2 Scope

The system is a single public web page with client-side search over a fixed dataset.

In scope:

- loading and validating the supplied company dataset;
- unified search across current name, old name, and company number;
- normalisation, token matching, prefix matching, and spelling-tolerant matching;
- deterministic relevance ranking and match explanations;
- state and status filtering;
- result rendering with distinguishing company metadata;
- empty, no-result, invalid-input, and data-error states;
- CSV download of current results and the full list;
- responsive and accessible user interface;
- public static deployment;
- automated tests for search, data, and key user flows.

Out of scope:

- authentication and user accounts;
- server-side search APIs;
- database storage;
- company-profile pages;
- directors, financials, filings, charges, or MCA documents;
- record creation or editing;
- payments;
- live MCA or third-party data integration;
- analytics or behavioural tracking.

### 1.3 Definitions

| Term | Meaning |
|---|---|
| Company number | The 21-character identifier stored in `company_number`. The brief uses “company number”; the UI may also accept the common term CIN in helper text if needed. |
| Current name | The value in the `name` field. |
| Old name / former name | The optional value in the `old_name` field. The UI label is “Former name”. |
| Exact match | A normalised query that exactly equals a normalised searchable field. |
| Fuzzy match | A match that allows a limited number of character edits in a word. |
| Match reason | The strongest explanation for why a company appears, such as “Matched former name”. |
| Result set | All companies matching the current query and filters, before incremental rendering limits are applied. |
| Full list | All 600 companies in the supplied dataset. |
| P0 | Required for submission. |
| P1 | Expected if P0 quality is not endangered. |

### 1.4 References

1. FileSure take-home brief: “Company search”.
2. `companies.csv`: supplied fictional dataset with 600 records.
3. `PRD.md`: product goals, users, journeys, decisions, and acceptance criteria.
4. WCAG 2.2: accessibility target for the implemented page.

### 1.5 Requirement language

- **Must** indicates a mandatory requirement.
- **Should** indicates a strong expectation that may be changed only with a documented reason.
- **May** indicates an optional enhancement.

Each functional requirement has a stable identifier. Tests and code reviews should reference these identifiers where practical.

---

## 2. Overall description

### 2.1 Product perspective

The system is a static web application. The company dataset is bundled with the deployed site, validated during the build, and searched entirely in the user’s browser.

This architecture is appropriate because:

- the dataset contains only 600 records;
- search must feel immediate;
- the page must be public and free to host;
- no user data needs to be stored;
- fewer moving parts reduce deployment and live-interview change risk.

The architecture must still separate data loading, search logic, filtering, CSV generation, and presentation so that the search rules can be tested and changed independently of the UI.

### 2.2 User classes

| User | Technical expectation | Primary need |
|---|---|---|
| Chartered accountant / compliance professional | Comfortable with company numbers and statuses | Precise identification and CSV export |
| Lawyer / legal researcher | Comfortable with former names and legal status | Traceability and unambiguous identity |
| Business owner | May know only part of a name | Plain-language search and recovery |
| Evaluator | Tests edge cases and inspects code | Predictable behaviour, tests, and explainable architecture |

No user class requires an account.

### 2.3 Operating environment

The system must run in current versions of Chrome, Edge, Firefox, and Safari on desktop and mobile. It must be deployable to a free static host such as Vercel, Netlify, or GitHub Pages.

The system must not depend on:

- a paid API;
- a database;
- server-side rendering;
- user sign-in;
- external fonts or images for core functionality.

### 2.4 Design and implementation constraints

1. The supplied CSV is the source of truth for company facts.
2. The application must not invent company fields.
3. Search logic must be implemented in testable application code, not hidden inside UI components.
4. The public page must work without sign-in.
5. The repository must be public for submission.
6. AI-chat exports and the video are submission artefacts, not runtime features.
7. The implementation should favour clarity over framework complexity because the candidate may be asked to modify it live.

### 2.5 Assumptions and dependencies

1. The dataset remains fixed for the assignment.
2. Company numbers are unique.
3. State and status values come from the dataset; the UI must not hard-code a list that would silently omit a value present in the data.
4. Paid-up capital is stored as a whole number of rupees.
5. Incorporation dates use ISO `YYYY-MM-DD` format in the CSV.
6. A blank `old_name` means no former name is available in the dataset, not that the company never changed its name in reality.

---

## 3. System architecture

### 3.1 Recommended implementation

The recommended baseline is:

- **React + TypeScript + Vite** for a maintainable static single-page application;
- **custom search module** written in TypeScript;
- **Vitest** for unit and component tests;
- **Playwright** or equivalent browser tests for critical flows;
- **static deployment** to Vercel, Netlify, or GitHub Pages.

A framework is not itself a requirement. An equivalent implementation is acceptable if it preserves the module boundaries, testability, accessibility, and public deployment requirements in this SRS.

No fuzzy-search library is required. If one is introduced, its ranking must still satisfy the exact-match priority, match-explanation, and deterministic-order requirements, and the candidate must be able to explain its behaviour.

### 3.2 Component responsibilities

| Component | Responsibility |
|---|---|
| Dataset | Supplied `companies.csv`, preserved as the source file. |
| Data loader / validator | Parses records, validates required fields and types, exposes typed company objects and filter options. |
| Normalisation module | Converts names, queries, and company numbers into comparable forms. |
| Search engine | Scores current name, former name, and company number; returns ranked matches with reasons. |
| Filter module | Applies state and status filters without disturbing relevance order. |
| CSV exporter | Serialises current results or the full list safely for spreadsheet use. |
| Search UI | Query input, filters, reset, result summary, suggestions, and download actions. |
| Result list | Renders company cards, match reasons, status badges, and copy actions. |
| State / URL synchronisation | Keeps query and filters shareable through URL parameters where implemented. |
| Test suite | Verifies data integrity, search ranking, filters, CSV output, accessibility basics, and critical flows. |

### 3.3 Data flow

1. The build includes the validated company dataset.
2. The page loads the dataset into memory.
3. The user enters a query and/or selects filters.
4. The query is normalised.
5. Each company is scored against current name, former name, and company number.
6. Companies below the relevance threshold are excluded when a query is present.
7. State and status filters are applied.
8. Remaining companies are sorted by relevance tier, score, and deterministic tie-breakers.
9. The UI renders the result count, match reasons, and an initial batch of result cards.
10. CSV export uses the complete result set, not only the rendered batch.

### 3.4 Deployment architecture

The deployed artefact is static HTML, CSS, JavaScript, and bundled data. No application server or database is required.

Deployment must provide:

- a public HTTPS URL;
- no sign-in wall;
- correct loading of JavaScript and data assets;
- a working page when opened directly from the submitted link;
- cache behaviour that does not serve a stale broken bundle after redeployment.


---

## 4. Data requirements

### 4.1 Source dataset

The source file is `companies.csv`. It must contain a header row and 600 company rows.

Required columns, in source order:

1. `company_number`
2. `name`
3. `old_name`
4. `state`
5. `incorporated`
6. `status`
7. `paid_up_capital_inr`

### 4.2 Field specification

| Field | Type | Required | Rules |
|---|---|---|---|
| `company_number` | String | Yes | Unique across the dataset; 21 characters in the supplied data; displayed in full. |
| `name` | String | Yes | Current legal name; duplicates are allowed and must be preserved. |
| `old_name` | String | No | Former name; blank when unavailable; searchable when present. |
| `state` | String | Yes | One of the states present in the dataset; used for filtering and display. |
| `incorporated` | ISO date | Yes | `YYYY-MM-DD`; displayed in human-readable form. |
| `status` | String | Yes | One of Active, Amalgamated, Strike Off, or Under Liquidation in the supplied data. |
| `paid_up_capital_inr` | Integer | Yes | Whole rupees; non-negative; displayed with Indian formatting. |

### 4.3 Dataset facts to preserve

The implementation and tests must account for these verified properties of the supplied file:

- 600 records;
- 424 unique current names;
- 132 repeated current-name groups;
- maximum of five records sharing one current name;
- 90 records with a former name;
- 10 distinct states;
- 4 distinct statuses;
- all company numbers unique;
- incorporation dates from 1985-01-05 to 2024-12-17;
- paid-up capital from ₹2,00,000 to ₹4,99,00,000.

### 4.4 Data validation

**DR-01:** The build or test suite must fail if the dataset does not contain exactly the expected header fields.

**DR-02:** The build or test suite must fail if any required field is blank.

**DR-03:** The build or test suite must fail if a company number is duplicated.

**DR-04:** The build or test suite must fail if an incorporation date cannot be parsed as a valid ISO date.

**DR-05:** The build or test suite must fail if paid-up capital is not a non-negative integer.

**DR-06:** Duplicate current names must not be treated as data errors.

**DR-07:** Blank former names must be represented as absent values, not as the strings `"null"`, `"undefined"`, or `"N/A"` in search indexing.

**DR-08:** The original CSV values must be preserved for download even when display formatting differs.

### 4.5 Display formatting

- Company number: uppercase, full value, monospaced or otherwise easy to compare character by character.
- Incorporation date: `23 Oct 1997` format.
- Paid-up capital: Indian grouping and a readable scale, for example `₹4.29 crore`; the exact rupee value should be available in the card or through an accessible label.
- Status: exact dataset label, title case as supplied.
- Former name: shown only when present, labelled “Former name”.

---

## 5. Functional requirements

### 5.1 Page load and initial state

**FR-01:** The page must load without requiring sign-in.

**FR-02:** The initial view must show the product name, a clear headline, one primary search input, state and status filters, and a full-list CSV download action.

**FR-03:** The search input label or placeholder must communicate that users can search by company name, former name, or company number.

**FR-04:** With no query and no filters, the page must show a guided empty state rather than an unexplained blank area.

**FR-05:** The guided empty state should include example searches, including a former-name or misspelling example.

**FR-06:** The page must disclose that the assignment dataset contains fictional companies.

**FR-07:** If dataset loading fails, the page must show a plain-language error and a retry action.

### 5.2 Search input

**FR-08:** The user must be able to type or paste a current name, former name, partial name, or company number into one input.

**FR-09:** Search must update as the user types without a full page reload. A short debounce is permitted if it does not make typing feel delayed.

**FR-10:** Pressing Enter must not reload the page or lose the query.

**FR-11:** The user must be able to clear the query with a visible clear action when text is present.

**FR-12:** Leading and trailing spaces must not affect results.

**FR-13:** Very long input must not freeze the page, overflow the layout, or produce an unhandled error. Input beyond the supported search length must be handled safely and explained if truncated.

**FR-14:** Symbols-only input must produce guidance rather than unrelated results.

### 5.3 Name search

**FR-15:** Search must match current company names case-insensitively.

**FR-16:** Search must match a distinctive partial name, such as `Manthan Logistics`, to the corresponding companies.

**FR-17:** Search must find companies when the legal suffix is omitted.

**FR-18:** Search must treat `Pvt` and `Private` as equivalent for matching.

**FR-19:** Search must treat `Ltd` and `Limited` as equivalent for matching.

**FR-20:** Search must ignore common punctuation differences, including full stops in abbreviations and repeated spaces.

**FR-21:** Search must tolerate ordinary spelling mistakes in medium and long words, subject to Section 6.

**FR-22:** Search should support reasonable word-order variation when all meaningful query words match strongly.

**FR-23:** Exact current-name matches must rank above partial and fuzzy matches.

**FR-24:** Companies with identical current names must all remain in the result set.

### 5.4 Former-name search

**FR-25:** Search must match the `old_name` field when present.

**FR-26:** A result found through its former name must display that former name.

**FR-27:** A former-name result must include a match explanation such as “Matched former name”.

**FR-28:** Legal-suffix normalisation must apply to former names as well as current names.

**FR-29:** If a query matches one company’s current name and another company’s former name, both may appear, but the current-name exact match must rank first and each result must explain its match.

### 5.5 Company-number search

**FR-30:** Search must match a full company number exactly.

**FR-31:** A full company-number search must return exactly one company from the supplied dataset.

**FR-32:** Search must match a meaningful partial company number.

**FR-33:** Company-number matching must ignore letter case and common separators such as spaces and hyphens.

**FR-34:** Exact company-number matches must rank above all name matches.

**FR-35:** Partial company-number matches must rank above fuzzy name matches.

**FR-36:** A one-character error in a full-length company number may be offered as a clearly labelled close match only when no exact or partial match exists. It must not be presented as an exact match.

### 5.6 Ranking and match explanation

**FR-37:** Results must be ordered by relevance using the tiers defined in Section 6.

**FR-38:** Ordering must be deterministic: the same query, filters, and dataset must always produce the same order.

**FR-39:** Each result must show the strongest applicable match reason.

**FR-40:** Fuzzy results must be labelled as similar-spelling matches rather than exact matches.

**FR-41:** The UI must not display an unexplained numeric relevance score to end users.

**FR-42:** Filtering must not change the relative relevance order of the companies that remain.

### 5.7 Result display

**FR-43:** The page must show the number of matching companies.

**FR-44:** Each result must show current legal name, company number, state, status, incorporation date, and paid-up capital.

**FR-45:** Each result must show the former name when one exists.

**FR-46:** Status must be communicated by text and not colour alone.

**FR-47:** Company numbers must not be truncated on mobile.

**FR-48:** If the result set is large, the page may render an initial batch and provide a “Show more” action. The displayed count and CSV export must still reflect the complete result set.

**FR-49:** A copy-company-number action should be provided, with visible or announced confirmation after copying.

**FR-50:** Result content must be rendered safely; dataset values and user input must not be injected as executable HTML.

### 5.8 Filters

**FR-51:** The user must be able to filter by state.

**FR-52:** The user must be able to filter by status.

**FR-53:** State and status filters must work independently and together.

**FR-54:** Filters must work with a text query and without one.

**FR-55:** Filter options must be derived from the dataset or validated against it.

**FR-56:** The default filter values must represent all states and all statuses.

**FR-57:** Changing a filter must update the result count and list immediately.

**FR-58:** The user must be able to clear filters individually or reset query and filters together.

**FR-59:** If filters produce no results, the no-result state must offer to clear them.

### 5.9 No-result and suggestion behaviour

**FR-60:** When no company matches, the page must state that clearly.

**FR-61:** The no-result state must suggest at least three recovery actions, such as checking spelling, removing the legal suffix, trying a former name, searching by company number, or clearing filters.

**FR-62:** The system should offer a clickable “Did you mean…?” suggestion when a sufficiently close name exists.

**FR-63:** Selecting a suggestion must update the query visibly; the system must not silently rewrite the user’s query.

**FR-64:** The full-list CSV download must remain available from the no-result state.

### 5.10 CSV download

**FR-65:** The user must be able to download the current result set as CSV.

**FR-66:** The user must be able to download the full 600-company list as CSV.

**FR-67:** The current-results download label must include the result count.

**FR-68:** Downloaded CSV must contain the seven source fields with the original header names.

**FR-69:** Downloaded CSV must preserve original company numbers, dates, statuses, and capital values.

**FR-70:** CSV generation must correctly quote fields containing commas, quotes, or line breaks.

**FR-71:** CSV generation must protect spreadsheet users from formula injection if a field begins with a spreadsheet formula character.

**FR-72:** The full-list download must contain 600 data rows plus one header row.

**FR-73:** The current-results download must contain exactly the companies in the current result set, in displayed relevance order.

### 5.11 URL state

**FR-74:** The page should encode query, state, and status in URL parameters so a search view can be shared or restored.

**FR-75:** Opening a shared URL must restore the corresponding query and filters.

**FR-76:** Browser back and forward behaviour must not leave the UI inconsistent with the URL where URL state is implemented.


---

## 6. Search algorithm specification

### 6.1 Normalisation

Before comparison, names and queries must be normalised by:

1. applying Unicode normalisation;
2. converting to lower case;
3. replacing punctuation with spaces, except where punctuation is part of a company-number query handled by company-number normalisation;
4. collapsing repeated whitespace;
5. trimming leading and trailing whitespace;
6. canonicalising legal abbreviations:
   - `pvt` → `private`
   - `ltd` → `limited`
7. tokenising on whitespace.

Company numbers must be normalised separately by:

1. converting to upper case;
2. removing spaces, hyphens, and other non-alphanumeric separators;
3. preserving the alphanumeric sequence exactly.

### 6.2 Searchable fields

Each company must be indexed by:

- normalised current name and its tokens;
- normalised former name and its tokens, when present;
- normalised company number;
- state and status for filtering.

State and status must not be treated as name-search fields unless a future requirement explicitly adds that behaviour. This prevents a query such as `Gujarat` from being confused with a company-name search.

### 6.3 Query classification

The search engine must evaluate name and company-number matching for every non-empty query. It may additionally classify a query as company-number-like when it contains digits and resembles a full or partial company number.

Classification must not prevent a valid name match from being considered. For example, a query containing a number-like token should still be checked against names if it does not match a company number.

### 6.4 Relevance tiers

Results must be assigned to the strongest applicable tier:

| Tier | Match type | Example |
|---:|---|---|
| 1 | Exact company number | `U16488TG1997PTC100685` |
| 2 | Exact current name | `Manthan Logistics Private Limited` |
| 3 | Exact former name | `Everline Foods Pvt Ltd` |
| 4 | Partial company number | `U16488TG1997` |
| 5 | Current-name prefix or all query tokens exact in current name | `Manthan Logistics` |
| 6 | Former-name prefix or all query tokens exact in former name | `Everline Foods` |
| 7 | Token-prefix match | `Manth Logist` |
| 8 | Fuzzy token match | `Manthn Logistcs` |
| 9 | Weak substring or close suggestion only | Shown only if it passes the minimum threshold; otherwise used for “Did you mean…?” |

Lower tier numbers rank first. Within a tier, a higher internal score ranks first.

### 6.5 Token matching

For a multi-token name query:

1. Legal-suffix tokens (`private`, `limited`) must be handled as supporting evidence, not as the only basis for a match.
2. At least one distinctive non-suffix token must match exactly, by prefix, or within the fuzzy threshold.
3. A company must not rank as a strong match merely because it contains “Private Limited”.
4. All distinctive query tokens should match for a strong result. If one token fails, the result may appear only as a weaker match when the remaining evidence is strong and the UI labels it appropriately.
5. Token order should not prevent a match when the same distinctive tokens are present.

### 6.6 Fuzzy matching rules

Fuzzy matching must use a bounded edit-distance method that handles insertion, deletion, substitution, and adjacent transposition. Damerau–Levenshtein distance is suitable.

Maximum allowed edits by query-token length:

| Token length | Maximum edits | Rationale |
|---:|---:|---|
| 1–3 | 0 | Very short words become unrelated too easily; exact or prefix matching only. |
| 4–6 | 1 | Allows one ordinary typo without excessive false positives. |
| 7 or more | 2 | Longer distinctive words can tolerate two errors while remaining recognisable. |

Additional rules:

- A fuzzy match must share enough initial structure or overall similarity to avoid unrelated results.
- Common generic tokens such as `india`, `trading`, `foods`, `chemicals`, and `logistics` must carry less weight than distinctive name tokens.
- Legal-suffix tokens must not create a fuzzy match by themselves.
- Fuzzy company-number matching is restricted by FR-36.

### 6.7 Scoring guidance

The exact numeric score is an implementation detail, but it must preserve these relationships:

1. Exact company number > exact current name > exact former name.
2. Exact name > prefix/token-exact name > token-prefix name > fuzzy name.
3. Current-name evidence > equivalent former-name evidence.
4. More matched distinctive tokens > fewer matched distinctive tokens.
5. Fewer edits > more edits.
6. A match on a distinctive token > a match only on a generic industry token.
7. A correct legal suffix may break a tie but must not outweigh a stronger distinctive-name match.

### 6.8 Tie-breaking

When tier and score are equal, ordering must be deterministic. The recommended tie-break order is:

1. current legal name A–Z;
2. state A–Z;
3. incorporation date, newest first;
4. company number A–Z.

Status must not be used as a hidden relevance signal. An “Active” company is not automatically the correct company merely because it is active.

### 6.9 Minimum threshold and suggestions

The search engine must exclude results below a minimum relevance threshold. If no result passes:

- return an empty result set;
- compute the closest reasonable name suggestion, if one exists;
- do not present the suggestion as a result until the user selects it.

A suggestion must be based on a real current or former name from the dataset.

### 6.10 Worked examples

| Query | Required behaviour |
|---|---|
| `Manthan Logistics Private Limited` | Five exact current-name results. |
| `manthan logistics` | The same five companies found without legal suffix. |
| `Manthn Logistcs` | Manthan Logistics companies returned as similar-spelling matches. |
| `Everline Foods Pvt Ltd` | Quillon Agro India Private Limited returned as an exact former-name match. |
| `everline foods private limited` | Same company returned after suffix canonicalisation. |
| `U16488TG1997PTC100685` | Exactly one exact company-number result. |
| `u16488tg1997` | Corresponding company returned as a partial company-number match. |
| `private limited` | Must not be treated as a distinctive company search; guidance or a very broad result state must be handled without implying precision. |
| `zzzzqqqq` | No results, with recovery guidance. |

---

## 7. External interface requirements

### 7.1 User interface

The interface must contain:

- product header;
- headline and short explanation;
- labelled search input;
- state filter;
- status filter;
- reset action;
- result summary;
- result list or empty/no-result state;
- current-results CSV download;
- full-list CSV download;
- fictional-dataset disclosure.

The interface must not require instructions, a tutorial, or sign-in before searching.

### 7.2 Responsive behaviour

- At approximately 360 CSS pixels wide, all controls and company numbers must remain readable without horizontal scrolling.
- At desktop widths, the layout must use space for comparison without making result cards excessively wide.
- Filters and download actions must wrap or stack predictably.
- Long company names and former names must wrap without overlapping metadata.
- The page must remain usable at 200% browser zoom.

### 7.3 Keyboard and assistive technology

- All interactive elements must be reachable and operable by keyboard.
- Focus must be visible.
- The search input and filters must have programmatic labels.
- Result-count changes must be announced through a polite live region or equivalent.
- Buttons must describe their action, including download counts where applicable.
- Status badges must expose their text to assistive technology.
- Decorative icons must not be announced as meaningful content.

### 7.4 Browser and device compatibility

The system should support the latest two major versions of Chrome, Edge, Firefox, and Safari at submission time. Core search and download functions must not depend on experimental browser APIs without a fallback.

### 7.5 External systems

No external runtime system is required. The deployed page must not need to call FileSure, MCA, or any third-party API to search the supplied dataset.


---

## 8. Non-functional requirements

### 8.1 Performance

**NFR-01:** After the page and dataset have loaded, a typical search over 600 records should complete in under 50 milliseconds on a modern laptop or phone, excluding rendering.

**NFR-02:** Typing must not visibly lag because of search computation.

**NFR-03:** Large result sets must use incremental rendering or an equivalent technique so that hundreds of cards do not block interaction.

**NFR-04:** The page should avoid large images, heavy animation, and unnecessary third-party scripts.

**NFR-05:** Core search must continue to work offline after the page and bundled dataset have loaded, subject to normal browser behaviour.

### 8.2 Accessibility

**NFR-06:** The implemented page should target WCAG 2.2 AA.

**NFR-07:** Normal text must meet AA contrast requirements against its background.

**NFR-08:** Interactive targets should be at least 44 × 44 CSS pixels where practical, especially on mobile.

**NFR-09:** Motion must be minimal and respect `prefers-reduced-motion`.

**NFR-10:** Information must not be conveyed by colour, position, or icon alone.

### 8.3 Reliability

**NFR-11:** Search, filtering, and CSV generation must be deterministic for the same inputs.

**NFR-12:** A malformed query must not crash the page.

**NFR-13:** A dataset-loading failure must produce a recoverable error state.

**NFR-14:** The public deployment must not depend on a local development server.

**NFR-15:** Refreshing the page must restore a usable search state, either empty or from URL parameters.

### 8.4 Security and privacy

**NFR-16:** User input and dataset values must be escaped or rendered through safe framework mechanisms.

**NFR-17:** The application must not collect, transmit, or store search queries.

**NFR-18:** The application must not include analytics, advertising, or tracking scripts for this assignment.

**NFR-19:** CSV export must mitigate spreadsheet formula injection.

**NFR-20:** No secrets, API keys, or private credentials may be committed to the public repository.

**NFR-21:** External links, if any, must not expose the user to unexpected sign-in or download behaviour.

### 8.5 Maintainability

**NFR-22:** Search scoring must be isolated in a pure, testable module.

**NFR-23:** Dataset validation must be separate from presentation components.

**NFR-24:** UI components must not contain duplicated ranking logic.

**NFR-25:** Requirement identifiers should be referenced in tests or comments where they clarify intent, without cluttering production code.

**NFR-26:** The README must explain how to run, test, build, and deploy the project.

**NFR-27:** Architecture decisions and trade-offs must be documented in the repository.

### 8.6 Compatibility

**NFR-28:** The page must work on current desktop and mobile browsers listed in Section 7.4.

**NFR-29:** CSV downloads must open in Microsoft Excel and Google Sheets without corrupting company numbers.

**NFR-30:** The layout must not require horizontal scrolling at common phone widths.

---

## 9. Error handling and edge cases

| Case | Required handling |
|---|---|
| Empty query, no filters | Guided empty state with examples and full-list download. |
| Empty query, filters selected | Show companies matching the filters. |
| Query with only spaces | Treat as empty. |
| Query with only symbols | Show guidance to enter a name or company number. |
| Query longer than supported length | Handle safely; explain truncation if applied; do not freeze or overflow. |
| Query with repeated words | Do not let repetition distort ranking materially. |
| Query is only `Private Limited` | Do not imply a precise match; guide the user to add a distinctive name word or handle as a broad search with clear count. |
| Exact name shared by multiple companies | Show all of them with distinguishing metadata. |
| Former name equals another company’s current name | Show both where relevant, rank current-name exact match first, and label each match reason. |
| Full company number with one wrong character | Offer only as a labelled close match if no exact/partial match exists. |
| State/status combination has no companies | Clear no-result state with filter-clearing action. |
| Dataset fails to load | Error message and retry; no blank page. |
| Clipboard copy fails | Show a fallback message and keep the company number selectable. |
| CSV download with zero results | Disable current-results download or explain why it is unavailable; keep full-list download. |

---

## 10. Verification and testing

### 10.1 Test levels

The project must include:

1. **Data tests** for row count, required fields, unique company numbers, valid dates, and valid capital values.
2. **Unit tests** for normalisation, token matching, fuzzy thresholds, ranking tiers, filters, and CSV serialisation.
3. **Component tests** for result cards, match reasons, empty states, and filter controls where practical.
4. **Browser tests** for the critical user journeys.
5. **Manual checks** for mobile layout, keyboard use, zoom, and public deployment.

### 10.2 Required search test cases

| Test ID | Input / action | Expected result |
|---|---|---|
| TC-01 | `Manthan Logistics Private Limited` | Five exact-name companies. |
| TC-02 | `manthan logistics` | Same five companies without legal suffix. |
| TC-03 | `Manthn Logistcs` | Manthan Logistics companies as similar-spelling matches. |
| TC-04 | `Everline Foods Pvt Ltd` | Quillon Agro India Private Limited with former-name explanation. |
| TC-05 | `everline foods private limited` | Same result after suffix canonicalisation. |
| TC-06 | `U16488TG1997PTC100685` | Exactly one company. |
| TC-07 | `u16488tg1997` | Corresponding company as partial company-number match. |
| TC-08 | Search a repeated name, then filter by one state | Only companies from that state remain. |
| TC-09 | Search a repeated name, then filter by `Active` | Only active companies remain. |
| TC-10 | `zzzzqqqq` | No-result state with recovery guidance. |
| TC-11 | Very long repeated query | No crash, freeze, or layout overflow. |
| TC-12 | Symbols-only query | Guidance state, not unrelated results. |
| TC-13 | Download current results after a known search/filter | CSV row count and company numbers match the result set. |
| TC-14 | Download full list | CSV contains header plus 600 data rows. |
| TC-15 | Keyboard-only search, filter, clear, and download | All actions reachable with visible focus. |
| TC-16 | Phone-sized viewport | No horizontal scrolling; company numbers fully visible. |
| TC-17 | Open deployed URL in a private/incognito window | Page works without sign-in. |

### 10.3 Ranking tests

Tests must prove that:

- exact company-number matches outrank name matches;
- exact current-name matches outrank exact former-name matches;
- exact former-name matches outrank fuzzy current-name matches;
- partial company-number matches outrank fuzzy name matches;
- legal-suffix-only evidence does not create a strong result;
- duplicate names are preserved;
- filtering does not reorder remaining results;
- repeated execution produces identical ordering.

### 10.4 Accessibility checks

Before submission:

- run an automated accessibility check on the main states;
- verify labels and focus order manually;
- verify status meaning without colour;
- verify 200% zoom;
- verify result-count announcements;
- verify touch-target sizes on mobile.

Automated checks do not replace manual keyboard and screen-reader sanity checks.

### 10.5 Deployment verification

After deployment, verify:

1. the public URL opens without sign-in;
2. search works on the deployed build, not only locally;
3. CSV downloads work from the deployed build;
4. mobile layout works on a real phone or accurate device emulation;
5. the GitHub repository is public;
6. README links point to the live page;
7. `ai-chats` exports open and contain the candidate’s messages in full.

---

## 11. Traceability matrix

| Brief requirement | PRD reference | SRS reference | Verification |
|---|---|---|---|
| Find by name | PRD-01, PRD-03 | FR-15–FR-24 | TC-01, TC-02 |
| Find by old name | PRD-04 | FR-25–FR-29 | TC-04, TC-05 |
| Find by company number | PRD-05 | FR-30–FR-36 | TC-06, TC-07 |
| Tolerate spelling mistakes | PRD-03 | FR-21, Section 6.6 | TC-03 |
| Tell similar companies apart | PRD-07 | FR-43–FR-50 | TC-01, TC-16 |
| Filter by state | PRD-08 | FR-51, FR-53–FR-59 | TC-08 |
| Filter by status | PRD-08 | FR-52–FR-59 | TC-09 |
| Clear no-match state | PRD-10 | FR-60–FR-64 | TC-10 |
| Download company list as CSV | PRD-11 | FR-65–FR-73 | TC-13, TC-14 |
| Put page online on a free host | Section 11 | Sections 3.4, 10.5 | TC-17 |
| Public code repository | Section 11 | NFR-26, NFR-27 | Deployment verification |
| Full AI chats in `ai-chats` | Sections 10–11 | Section 12 | Manual export check |
| Approximately five-minute video | Section 11 | Section 12 | Manual submission check |
| Phone and laptop quality | PRD-12 | Sections 7.2, 8.2 | TC-15, TC-16 |
| Empty, wrong, and very long input | PRD-10 | FR-13, FR-14, Section 9 | TC-10–TC-12 |

---

## 12. Submission requirements

The software submission is complete only when all of the following exist:

1. **Live link:** public page on a free host, opening without sign-in.
2. **Code repository:** public GitHub repository containing all code needed to run the page.
3. **AI chats:** every AI conversation for the task, unedited, saved as Markdown in an `ai-chats` folder in the repository, with share links where the brief requests them.
4. **Video:** approximately five minutes, maximum ten, showing the project as in a live interview and not read from a script.

The AI-chat files must be genuine exports. The candidate must open them and verify that their own messages appear in full. An AI-written reconstruction of a chat does not satisfy the brief.

The video should cover:

- what was built, demonstrated as a customer would use it;
- one example traced from input to result;
- what could go wrong and how it was checked;
- decisions made and alternatives rejected;
- how AI was steered;
- a real example of AI getting something wrong;
- how the error was noticed and fixed.

---

## 13. Acceptance criteria

The implementation satisfies this SRS when:

1. All P0 functional requirements pass their mapped tests.
2. The five exact `Manthan Logistics Private Limited` records are preserved and distinguishable.
3. Former-name search returns and explains the renamed company.
4. Full company-number search returns exactly one record.
5. Representative misspellings return the intended companies without burying exact matches.
6. State and status filters are exact.
7. No-result, empty, symbols-only, and very-long-input states are clear and safe.
8. Current-results and full-list CSV downloads are valid and complete.
9. The page is responsive, keyboard-usable, and publicly deployed without sign-in.
10. The repository contains code, tests, documentation, and verified AI-chat exports.
11. The submission video and links are sent before 30 December 2026, 11:59 PM IST.

---

## Appendix A: Dataset filter values

### States

- Delhi
- Gujarat
- Karnataka
- Kerala
- Maharashtra
- Rajasthan
- Tamil Nadu
- Telangana
- Uttar Pradesh
- West Bengal

### Statuses

- Active
- Amalgamated
- Strike Off
- Under Liquidation

Filter options should still be derived from or validated against the dataset so that a future data update does not silently omit a value.

## Appendix B: Architecture decision summary

| Decision | Alternative considered | Reason for choice |
|---|---|---|
| Static client-side search | Backend search API | 600 records do not justify server cost, latency, or failure modes. |
| Custom ranking module | Fuzzy-search library | Ranking must be explainable, testable, and changeable live. |
| Unified search box | Separate name/number modes | Users should not need to classify what they remember. |
| Both CSV downloads | Only filtered or only full list | Removes ambiguity in the brief and supports real workflows. |
| Incremental rendering | Render all cards at once | Keeps broad searches responsive while preserving complete counts and exports. |
| No analytics | Product analytics script | Assignment does not need tracking; privacy and simplicity win. |
| Fictional-data disclosure | Present as live official data | Honest presentation of the supplied dataset. |
