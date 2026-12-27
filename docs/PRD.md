# Product Requirements Document (PRD)

## FileSure Company Search

**Product:** Public company-search page for FileSure  
**Assignment:** FileSure AI Builder Intern take-home project  
**Dataset:** 600 fictional Indian companies and LLPs supplied in `companies.csv`  
**Document version:** 1.0  
**Date:** 27 December 2026  
**Submission deadline:** 30 December 2026, 11:59 PM IST  
**Status:** Approved for build planning

---

## 1. Executive summary

FileSure helps users find official Indian company and LLP records. The first step in that journey is identifying the correct legal entity. That sounds simple until the user remembers only an approximate name, an old name, a partial company number, or a name shared by several companies.

This project will deliver a public, mobile-friendly company-search page over the supplied list of 600 fictional companies. A first-time visitor should be able to search by current name, former name, or company number; tolerate ordinary spelling mistakes; narrow results by state and status; understand why each result matched; distinguish similar companies; recover easily when nothing matches; and download the company list as CSV.

The page should feel ready to sit on `filesure.in`: calm, precise, trustworthy, and useful to chartered accountants, lawyers, and business owners. It should not feel like a generic student CRUD application or a decorative AI demo.

The product is intentionally narrow. It is a search and identification experience, not a full company-profile product. Directors, financials, filings, MCA documents, accounts, payments, and saved searches are outside this assignment.

### Product promise

> Type the name or number you remember. FileSure will help you find the exact company, even if the spelling is imperfect or the company has changed its name.

---

## 2. Problem statement

### 2.1 User problem

People rarely remember a company exactly as it is registered. They may:

- misspell one or more words;
- omit “Private”, “Limited”, “India”, or another part of the legal name;
- use “Pvt Ltd” instead of “Private Limited”;
- remember a former name rather than the current name;
- know only part of the company number;
- find several companies with the same or nearly the same name;
- need to check whether a company is active, struck off, amalgamated, or under liquidation;
- need the result in a spreadsheet for further work.

A literal substring search fails many of these cases. An overly loose fuzzy search creates the opposite problem: it returns plausible-looking but wrong companies without explaining the match. For a records product, false confidence is worse than a clear “no match”.

### 2.2 Evidence from the supplied dataset

The dataset was inspected before defining the product. It contains:

| Observation | Product implication |
|---|---|
| 600 company records | Search can run instantly in the browser; no backend is required for this assignment. |
| 7 fields per record | Results can show enough identity evidence without inventing extra company data. |
| Only 424 unique current names | Duplicate names are a core case, not an edge case. |
| 132 current names repeat; some appear 5 times | Results must never be deduplicated by name. Company number and other fields must be visible. |
| 90 records have an old name | Former-name search and match labelling are essential. |
| Old names use both “Private Limited” and “Pvt Ltd” | Legal-suffix normalisation is required. |
| Every company number is unique and 21 characters long | Company number is the strongest identity signal and should be easy to scan and copy. |
| 10 states are represented | State filtering is useful and the filter list can be derived from the data. |
| 4 statuses are represented | Status must be visible and filterable, with text labels rather than colour alone. |
| Incorporation dates range from 1985 to 2024 | Incorporation date helps distinguish same-name companies. |
| Paid-up capital ranges from ₹2 lakh to ₹4.99 crore | Capital is another distinguishing field and should use Indian number formatting. |

### 2.3 Why this matters to FileSure

Search is the front door to the rest of FileSure. If users cannot identify the right entity, they cannot trust or use the deeper records behind it. A good search experience therefore has to balance three qualities:

1. **Forgiveness:** imperfect input should still lead somewhere useful.
2. **Precision:** exact and stronger matches must outrank weak similarities.
3. **Explainability:** users should see whether a result matched the current name, former name, company number, or a similar spelling.

---

## 3. Goals and non-goals

### 3.1 Goals

The product must:

1. Find companies by current name, old name, or company number.
2. Tolerate common spelling mistakes, missing legal suffixes, punctuation differences, and extra spaces.
3. Rank exact matches above approximate matches.
4. Show enough information to distinguish similar and identical names.
5. Filter by state and status.
6. Make empty, invalid, very long, and no-result states clear and recoverable.
7. Allow CSV download of the current results and of the full 600-company list.
8. Work well on phones and laptops without instructions.
9. Be publicly accessible without sign-in.
10. Be understandable and changeable in a later live interview round.

### 3.2 Non-goals

The following are explicitly out of scope:

- user accounts, sign-in, saved companies, or search history;
- director, shareholder, financial, filing, charge, or document data;
- a full company-profile page;
- editing or adding company records;
- payments or subscriptions;
- live MCA integration;
- maps or registered-office addresses, because the dataset does not contain them;
- AI-generated company summaries;
- claiming that the fictional assignment data is an official record.

### 3.3 Product principles

**Exactness before cleverness.** A company-number match or exact legal-name match must never be buried below fuzzy results.

**Never hide ambiguity.** If five companies share a name, show five companies and make their differences obvious.

**Explain the match.** “Matched former name” is more trustworthy than an unexplained result.

**Recover, do not dead-end.** A no-result page should suggest concrete next steps and preserve the user’s filters where useful.

**Design for professional use.** The interface should be quiet, legible, and dense enough for comparison, while remaining friendly to a first-time visitor.

**No invented data.** Every displayed company fact must come from the supplied CSV.

---

## 4. Target users and jobs to be done

### 4.1 Chartered accountant or compliance professional

**Situation:** Verifying a client, vendor, or counterparty before preparing filings or advice.  
**Needs:** Exact legal identity, company number, status, state, incorporation date, and a downloadable list.  
**Job:** “When I have an approximate company name, help me identify the correct registered entity quickly and confidently.”

### 4.2 Lawyer or legal researcher

**Situation:** Checking the correct party name and status for a notice, contract, diligence note, or dispute.  
**Needs:** Former-name matching, status clarity, and no silent merging of similar entities.  
**Job:** “When a document uses an old or slightly wrong company name, help me trace it to the current record without guessing.”

### 4.3 Business owner or operator

**Situation:** Checking a supplier, customer, partner, or competitor.  
**Needs:** Plain language, mobile access, and an obvious answer to “is this the right company and is it active?”  
**Job:** “When I only remember part of a company’s name, help me find it and understand the result without professional jargon.”

### 4.4 FileSure evaluator

**Situation:** Testing the page as a first-time visitor and later asking for a live change.  
**Needs:** Predictable behaviour, visible quality, clear architecture, tests, and honest AI-use evidence.  
**Job:** “Show that the product works, that the builder understands it, and that it can be changed safely.”

---

## 5. Core user journeys

### Journey A: Search by remembered name

1. User opens the page and immediately sees one prominent search box.
2. User types part of a name, such as `Manthan Logistics`.
3. Results update without a page reload.
4. Each result shows the legal name, company number, state, status, incorporation date, paid-up capital, and former name when present.
5. User compares same-name companies and identifies the correct one.

### Journey B: Search with a spelling mistake

1. User types `Manthn Logistcs`.
2. The system recognises the likely intended words.
3. Relevant companies appear with a “Similar spelling” match explanation.
4. Exact matches, if any exist for another query, remain above approximate matches.

### Journey C: Search by former name

1. User types `Everline Foods Pvt Ltd`.
2. The result shows the current name, **Quillon Agro India Private Limited**.
3. The result explicitly says it matched the former name.
4. The user is not left wondering why a differently named company appeared.

### Journey D: Search by company number

1. User pastes a full or partial company number, possibly in lower case or with spaces.
2. The exact or partial company-number match appears first.
3. The company number is displayed in a monospaced, easy-to-verify format with a copy action.

### Journey E: Narrow similar results

1. User searches a common or repeated name.
2. User selects a state, a status, or both.
3. The result count updates and active filters are visible.
4. User can clear one filter or reset the whole search.

### Journey F: No match

1. User enters a name that does not match any record.
2. The page states plainly that no companies match.
3. It suggests checking the spelling, removing legal suffixes, trying a former name, searching by company number, or clearing filters.
4. If a close alternative exists, it offers a clickable “Did you mean…?” suggestion.
5. The full CSV remains downloadable.

### Journey G: Download for further work

1. User searches and filters to the needed set.
2. User downloads the current results as CSV.
3. The file contains the same company fields in a clean, spreadsheet-safe format.
4. A separate full-list download remains available for all 600 companies.


---

## 6. Functional scope

### 6.1 Priority definitions

- **P0:** Required for a valid submission.
- **P1:** Should be included if it does not endanger P0 quality.
- **P2:** Future enhancement; not part of this assignment.

### 6.2 Feature requirements

| ID | Priority | Requirement | User value |
|---|---|---|---|
| PRD-01 | P0 | One prominent search input accepting name, former name, or company number. | No need to choose a search mode before typing. |
| PRD-02 | P0 | Search updates as the user types, with a clear action and keyboard support. | Fast feedback on desktop and mobile. |
| PRD-03 | P0 | Match current names exactly, partially, by tokens, by prefix, and with spelling tolerance. | Finds companies from imperfect memory. |
| PRD-04 | P0 | Match old names and label those results as former-name matches. | Traces renamed companies. |
| PRD-05 | P0 | Match full and partial company numbers regardless of case and separators. | Supports precise professional lookup. |
| PRD-06 | P0 | Rank exact company-number and exact-name matches above fuzzy matches. | Prevents false confidence. |
| PRD-07 | P0 | Show legal name, company number, state, status, incorporation date, paid-up capital, and old name when present. | Distinguishes near-twins. |
| PRD-08 | P0 | Filter by one state and one status, independently or together. | Narrows repeated names. |
| PRD-09 | P0 | Show result count and active search/filter state. | Makes the current view understandable. |
| PRD-10 | P0 | Provide clear empty, loading, error, and no-result states. | Avoids confusion and dead ends. |
| PRD-11 | P0 | Download current results as CSV and download the full list as CSV. | Supports spreadsheet workflows and satisfies the brief literally. |
| PRD-12 | P0 | Work responsively from small phones to desktop. | Professional users may search anywhere. |
| PRD-13 | P0 | Meet accessibility basics: labels, focus visibility, keyboard use, sufficient contrast, and status text. | Usable by more people and more trustworthy. |
| PRD-14 | P1 | “Did you mean…?” suggestions for weak or failed searches. | Helps recovery without silently changing the query. |
| PRD-15 | P1 | Copy-company-number action with confirmation feedback. | Reduces transcription errors. |
| PRD-16 | P1 | Shareable URL state for query, state, and status. | A result view can be sent to a colleague. |
| PRD-17 | P1 | Example searches on the empty state. | Teaches the product without instructions. |
| PRD-18 | P2 | Company profile, directors, filings, documents, accounts, and saved searches. | Future FileSure product depth, outside this task. |

### 6.3 Search behaviour requirements

The search experience must:

- ignore letter case;
- ignore repeated spaces and common punctuation;
- treat `Pvt` and `Private` as equivalent;
- treat `Ltd` and `Limited` as equivalent;
- find a company when the user omits the legal suffix;
- support word-order variation for multi-word names where the words are otherwise strong matches;
- tolerate one spelling error in medium-length words and up to two in longer words, subject to the detailed rules in the SRS;
- avoid fuzzy matching very short words so aggressively that unrelated companies appear;
- search current name, old name, and company number in one query;
- explain the strongest reason each result matched;
- keep duplicate names as separate results;
- apply state and status filters after relevance scoring, without changing the relevance order of the remaining results;
- never silently replace the user’s query with a suggestion.

### 6.4 Result-card requirements

Each result must make the following scannable:

1. **Current legal name** as the primary heading.
2. **Status** as a labelled badge, for example “Active” or “Strike Off”.
3. **Company number** in full, not truncated.
4. **State**.
5. **Incorporation date** in a human-readable Indian format, for example `23 Oct 1997`.
6. **Paid-up capital** in Indian formatting, for example `₹4.29 crore` with the exact value available where space permits.
7. **Former name**, when present.
8. **Match reason**, such as “Exact name match”, “Matched former name”, “Company number match”, or “Similar spelling”.
9. **Copy action** for the company number.

The design must not use colour as the only way to communicate status. “Strike Off” and “Under Liquidation” must remain understandable in greyscale and to screen-reader users.

### 6.5 Filter requirements

- State filter options are derived from the dataset and sorted alphabetically.
- Status filter options are Active, Amalgamated, Strike Off, and Under Liquidation.
- “All states” and “All statuses” are the default options.
- Filters can be used with or without a text query.
- Changing a filter updates the result count immediately.
- Active filters are visible and removable.
- A reset action clears query and filters.
- If filters cause a no-result state, the page says so and offers to clear them.

### 6.6 Download requirements

Two download actions are required:

1. **Download results (CSV):** downloads the companies matching the current query and filters, in the displayed relevance order.
2. **Download full list (CSV):** downloads all 600 companies.

The result-download label must include the count, for example `Download 12 results (CSV)`. When there are no results, that action is disabled or replaced with a clear explanation; the full-list download remains available.

Downloaded CSV must preserve the original seven fields and values. It must open cleanly in Excel and Google Sheets and must not corrupt company numbers or dates.

### 6.7 Empty and edge states

| State | Required behaviour |
|---|---|
| First visit, no query or filters | Show the search prompt, brief guidance, example searches, dataset summary, and full-list download. Do not dump all 600 cards without context. |
| Query with results | Show count, match explanations, filters, and download-results action. |
| Query with no results | State that nothing matched, show recovery suggestions, offer a close alternative if available, and keep full-list download visible. |
| Filters with no results | Explain that the selected filters may be too narrow and provide one-click clearing. |
| Very long input | Do not break layout or freeze the page; search safely and show a helpful message if the input is beyond the supported length. |
| Symbols-only input | Treat as no meaningful search terms and guide the user to type a name or company number. |
| Data fails to load | Show a plain-language error and a retry action; do not show a blank page. |
| Offline after load | Search should continue to work because the dataset is bundled with the page. |

---

## 7. Experience and visual design

### 7.1 Design direction

The page should look like a serious records product:

- a restrained FileSure-style header;
- a clear headline such as “Find the right company, even if the name is not exact”;
- one dominant search field;
- filters directly below or beside search;
- result cards with strong typographic hierarchy;
- generous spacing without wasting professional users’ time;
- a calm colour palette with one confident accent;
- status colours used sparingly and always paired with text;
- no stock-photo hero, decorative animation, or generic AI gradient treatment.

### 7.2 Layout

**Desktop**

- Header with product name and a short trust cue.
- Search panel containing the query field, state filter, status filter, reset, and download actions.
- Result summary above the list.
- Results in a readable single column or two-column layout only if comparison remains easy. Company identity is more important than card density.
- Footer noting that the assignment dataset contains fictional companies.

**Mobile**

- Search field remains the first and largest control.
- Filters stack or sit in a compact two-column row without horizontal scrolling.
- Result metadata wraps cleanly; company number remains fully visible.
- Download and reset actions remain reachable without covering content.
- Touch targets are at least 44 × 44 CSS pixels where practical.

### 7.3 Content and tone

Copy should be direct and professional:

- “Search by company name, former name, or company number”
- “5 companies found”
- “Matched former name”
- “No companies match your search”
- “Try removing ‘Private Limited’, checking the spelling, or clearing the filters.”

Avoid claims such as “official MCA data” for this fictional dataset. A small footer should state: “Demonstration dataset: 600 fictional companies supplied for this project.”

### 7.4 Accessibility

The product should target WCAG 2.2 AA for the implemented page:

- every control has a visible label;
- focus order follows the visual order;
- focus indicators are clearly visible;
- result-count changes are announced politely to assistive technology;
- status and match reasons are text, not colour alone;
- text contrast meets AA requirements;
- the page remains usable at 200% zoom;
- motion is minimal and respects reduced-motion preferences.

---

## 8. Product decisions

| Decision | Choice | Reason |
|---|---|---|
| Search modes | One unified search box | Users should not need to know whether they remember a current name, old name, or number. |
| Backend | No backend for the assignment | 600 records can be searched instantly and reliably in the browser; a server would add failure modes without user value. |
| Search engine | Custom, explainable scoring rather than a black-box fuzzy library | The builder must explain ranking in the video and change it live if shortlisted. |
| Duplicate names | Always separate results | Collapsing duplicates would hide the exact ambiguity the product must resolve. |
| Match explanation | Show the strongest match reason | Builds trust and helps users judge approximate results. |
| Download | Both current results and full list | “Download the company list” is ambiguous; offering both is clearer than guessing. |
| Initial state | Guided empty state, not all 600 cards | A first-time visitor needs orientation; filters or search reveal the list intentionally. |
| Filters | One state and one status at a time | Matches the brief and keeps the interface simple; multi-select can be added later. |
| Sorting | Relevance only | The brief asks for finding the right company, not browsing analytics. Deterministic tie-breaking keeps results stable. |
| Dataset honesty | Label the data as fictional in the footer | Prevents the demo from being mistaken for official records. |

---

## 9. Success metrics and evaluation

Because this is a take-home project, success is judged through product quality, automated checks, presentation, design, architecture, and AI steering. The following measures define “good” for the build.

### 9.1 Functional success

- Exact current-name searches return the exact company or companies first.
- Exact former-name searches return the renamed company with a former-name explanation.
- Full company-number searches return exactly one company.
- Partial company-number searches return the relevant company or companies without unrelated noise.
- Representative misspellings return the intended company in the top results.
- State and status filters never return records outside the selected values.
- Duplicate names remain separate and distinguishable.
- CSV downloads contain the expected rows and fields.

### 9.2 Usability success

In a five-person informal test, at least four participants should be able to:

1. find a company from a partial name;
2. find a company from its former name;
3. distinguish two same-name companies;
4. apply a state or status filter;
5. recover from a no-result search;
6. download the current results;

without being given instructions beyond the task itself.

### 9.3 Quality success

- No horizontal scrolling at common phone widths.
- No clipped company numbers.
- Search feels immediate for the 600-record dataset.
- Keyboard-only users can search, filter, clear, and download.
- Automated accessibility checks report no critical violations.
- The public link opens without sign-in.
- The repository contains the code, tests, documentation, and required AI-chat exports.

### 9.4 Assessment alignment

| FileSure criterion | Points | How this product addresses it |
|---|---:|---|
| AI steering | 35 | Dataset inspection before build, explicit decisions, tests for AI-generated search logic, unedited chat exports, and a video explaining corrections. |
| System architecture | 20 | Small static architecture, pure search module, validated data pipeline, clear component boundaries, and documented trade-offs. |
| Functionality | 20 | Name, former-name, company-number, typo-tolerant search; filters; no-result recovery; CSV downloads. |
| Presentation | 15 | README, PRD, SRS, test evidence, and an unscripted walkthrough from input to result. |
| Design | 10 | Professional records-product design, responsive layout, accessible states, and careful typography. |


---

## 10. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Fuzzy search returns wrong companies confidently | User identifies the wrong legal entity | Tiered ranking, match explanations, conservative thresholds for short words, and exact-match priority. |
| Duplicate names look like a bug | User thinks results were repeated accidentally | Show company number, state, status, incorporation date, capital, and former name on every card. |
| Former-name result looks unrelated | User distrusts the result | Label the former-name match and display the former name. |
| Legal suffix handling hides company type | Private and public companies become hard to distinguish | Normalise abbreviations for matching, but display the full registered name and reward exact suffix matches. |
| Broad searches return hundreds of cards | Page becomes slow or overwhelming | Show the count, render incrementally, and keep filters/download available for the full matching set. |
| Download ambiguity | Evaluator expects the full list while user expects filtered results | Provide both actions with explicit labels and counts. |
| Overbuilding the architecture | More failure modes and harder live changes | Static site, no backend, small modules, and tests around the search core. |
| AI-generated code is accepted without checking | Hidden ranking or accessibility defects | Unit tests with real dataset examples, manual edge-case checks, and documented corrections. |
| Fictional data is mistaken for official records | Misleading product claim | Footer disclosure and no “official record” claim for the demo dataset. |
| AI-chat export is incomplete | Submission is not reviewed | Keep an `ai-chats` folder from the start and verify every export opens and contains the user’s messages in full. |

---

## 11. Release and submission plan

### 11.1 Build sequence

1. Validate and freeze the supplied CSV as the source dataset.
2. Implement and test the pure search and ranking module.
3. Build the responsive search interface and all empty/no-result states.
4. Add filters, result explanations, copy action, and CSV downloads.
5. Test on mobile and desktop widths, keyboard-only, and with representative misspellings.
6. Deploy to a free public host.
7. Push the public GitHub repository with code, data, tests, README, PRD, and SRS.
8. Export every AI conversation unedited into `ai-chats` as Markdown and verify the files.
9. Record the approximately five-minute unscripted video.
10. Submit the live link, repository link, AI chats, and video before the deadline.

### 11.2 Submission checklist

- [ ] Live page opens publicly without sign-in.
- [ ] Search works by current name.
- [ ] Search works by former name.
- [ ] Search works by full and partial company number.
- [ ] Misspelt names return sensible results.
- [ ] Duplicate names are distinguishable.
- [ ] State filter works.
- [ ] Status filter works.
- [ ] No-result state explains what to try next.
- [ ] Current-results CSV downloads correctly.
- [ ] Full-list CSV downloads all 600 companies.
- [ ] Page works on a phone-sized viewport.
- [ ] Public GitHub repository contains all code.
- [ ] `ai-chats` contains every AI conversation as unedited Markdown.
- [ ] Video is approximately five minutes and not read from a script.
- [ ] Final submission is sent before 30 December 2026, 11:59 PM IST.

---

## 12. Acceptance criteria

The product is acceptable when all of the following are true:

1. Searching `Manthan Logistics Private Limited` shows all five companies with that exact current name, each with a different company number and distinguishing metadata.
2. Searching `Manthn Logistcs` returns Manthan Logistics companies as similar-spelling matches.
3. Searching `Everline Foods Pvt Ltd` returns **Quillon Agro India Private Limited** and explains that it matched the former name.
4. Searching `U16488TG1997PTC100685` returns exactly one company.
5. Searching a partial company number such as `U16488TG1997` returns the corresponding company before weaker matches.
6. Applying a state filter returns only companies from that state.
7. Applying a status filter returns only companies with that status.
8. A nonsense query produces a clear no-result state with recovery guidance.
9. A very long query does not break the layout or freeze the page.
10. Downloading results produces a valid CSV with the expected number of rows.
11. Downloading the full list produces a valid CSV with 600 company rows plus the header.
12. The page is usable at phone and desktop widths without horizontal scrolling.
13. The public deployment requires no sign-in.

---

## 13. Assumptions and open questions

### 13.1 Assumptions made for this build

1. The supplied CSV is the complete and fixed dataset for the assignment.
2. “Company number” means the 21-character identifier in the `company_number` field.
3. A static public page is acceptable; no account or server-side search is expected.
4. Downloading both filtered results and the full list is preferable to choosing one interpretation silently.
5. One state and one status filter at a time satisfy the brief.
6. The fictional nature of the data should be disclosed subtly in the footer.

### 13.2 Questions for a real FileSure product team

These do not block the assignment, but would matter before a production launch:

1. Should search results link to full company profiles, and what identity evidence should appear before the click?
2. How should LLPINs and other entity identifiers be handled alongside company numbers?
3. Should former-name matches be ranked below current-name matches even when the former name is exact?
4. Should users be able to filter by multiple states or statuses?
5. Should paid-up capital be shown exactly, rounded, or hidden until the profile page?
6. What search analytics may be collected while respecting user privacy?
7. How frequently would production data refresh, and how would stale results be labelled?

---

## Appendix A: Representative test searches

| Search | Expected behaviour |
|---|---|
| `Manthan Logistics Private Limited` | Five exact-name companies, clearly distinguished. |
| `manthan logistics` | Same companies found without the legal suffix. |
| `Manthn Logistcs` | Manthan Logistics companies found as similar-spelling matches. |
| `Everline Foods Pvt Ltd` | Quillon Agro India Private Limited, labelled as a former-name match. |
| `everline foods private limited` | Same result despite the expanded legal suffix. |
| `U16488TG1997PTC100685` | Exactly one company. |
| `u16488tg1997` | Corresponding company found from a partial, lower-case number. |
| `Quillon Agro` | Current-name matches ranked before weaker similarities. |
| `zzzzqqqq` | Clear no-result state with recovery guidance. |
| Very long repeated text | Safe handling, no layout break or freeze. |

## Appendix B: Source material

- FileSure take-home brief supplied by the candidate.
- `companies.csv` supplied with the brief: 600 fictional company records.
- Dataset observations in this PRD were derived directly from that CSV on 27 December 2026.
