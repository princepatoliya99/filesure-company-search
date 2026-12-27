# Build Plan

## FileSure Company Search

**Document version:** 1.0  
**Date:** 27 December 2026  
**Submission deadline:** 30 December 2026, 11:59 PM IST  
**Related documents:** `PRD.md`, `SRS.md`, `ARCHITECTURE_DIAGRAMS.md`

---

## 1. Build strategy

Build the smallest complete product that can be explained, tested, deployed, and changed live.

The core application is planned as a focused **three-hour build**, matching the spirit of the assignment. Deployment, repository packaging, AI-chat export, and video recording are planned separately so they do not become last-minute surprises.

### Non-negotiable rules

1. **Search correctness before visual polish.** A beautiful page that returns the wrong company fails the product.
2. **Exact matches before fuzzy matches.** Never let approximate similarity bury identity evidence.
3. **Duplicates stay visible.** Same-name companies are separate legal entities in the dataset.
4. **Every AI suggestion gets checked.** Tests and real dataset examples decide whether code stays.
5. **No backend without a user need.** Six hundred records belong in the browser for this assignment.
6. **Submission artefacts are part of the build.** Live link, public repo, `ai-chats`, and video are not afterthoughts.
7. **Public steps need explicit approval.** Do not push or deploy until PP says to do that exact step.

---

## 2. Time budget

| Block | Target time | Outcome |
|---|---:|---|
| Phase 0: Foundation | 15 minutes | Project scaffold, docs/data in place, scripts working |
| Phase 1: Data layer | 20 minutes | Typed, validated 600-company dataset |
| Phase 2: Search core | 45 minutes | Ranking, filters, suggestions, and unit tests |
| Phase 3: Interface | 40 minutes | Search page, result cards, responsive layout |
| Phase 4: States and actions | 30 minutes | Filters, empty/no-result states, CSV, copy, URL state |
| Phase 5: Quality gate | 30 minutes | Mobile, keyboard, accessibility, browser tests, fixes |
| **Core build total** | **3 hours** | Working local product |
| Phase 6: Deploy and repository | 30 minutes | Public link and public GitHub repo |
| Phase 7: Submission package | 45–60 minutes | AI-chat exports, video, final submission check |

The PRD, SRS, architecture diagrams, and this plan are planning artefacts already prepared before the core build clock starts.

### Calendar-safe sequencing

- Keep Monday 28 to Wednesday 30 December, 2:00–6:00 PM IST, free for a possible Atomcrest interview slot.
- Prefer completing the core build before Wednesday.
- Leave Wednesday for deployment verification, AI-chat export, video, and submission buffer.
- Do not start a risky redesign on the deadline day.

---

## 3. Phase 0 — Foundation

**Target:** 15 minutes

### Tasks

- Create the React + TypeScript + Vite project structure.
- Add the supplied `companies.csv` unchanged under `data/`.
- Place PRD, SRS, architecture diagrams, and build plan under `docs/`.
- Create `ai-chats/` immediately with an export checklist.
- Configure scripts for development, build, unit tests, and browser tests.
- Add a README skeleton with live-link and run/test placeholders to be completed truthfully later.
- Confirm no secrets or private files are present.

### Exit criteria

- The app starts locally.
- TypeScript compiles.
- The dataset file hash matches the supplied CSV.
- The folder structure matches the architecture document.

### Verification

```bash
npm install
npm run dev
npm run build
```

### Suggested commit

```text
chore: scaffold FileSure company search
```

Do not push until PP explicitly approves the public step.

---

## 4. Phase 1 — Data layer

**Target:** 20 minutes

### Tasks

- Define the `Company` type.
- Parse the CSV into typed records.
- Validate:
  - exact header fields;
  - 600 data rows;
  - required fields present;
  - unique company numbers;
  - valid ISO incorporation dates;
  - non-negative integer paid-up capital.
- Preserve duplicate names.
- Convert blank former names to `null`.
- Derive sorted state and status filter options from the data.
- Add formatting helpers for date and Indian currency display.

### Exit criteria

- Data tests pass.
- The app can display the total record count from loaded data.
- Invalid data fails loudly in tests rather than silently producing wrong results.

### Verification

```bash
npm test -- data
```

### Suggested commit

```text
feat: add validated company dataset layer
```

---

## 5. Phase 2 — Search core

**Target:** 45 minutes

This is the highest-risk and highest-value phase. Build and test it before polishing the interface.

### Tasks

- Implement name normalisation:
  - lower case;
  - punctuation to spaces;
  - repeated-space collapse;
  - `Pvt` → `Private`;
  - `Ltd` → `Limited`.
- Implement company-number normalisation:
  - upper case;
  - remove spaces, hyphens, and separators.
- Score current name, former name, and company number separately.
- Implement relevance tiers:
  1. exact company number;
  2. exact current name;
  3. exact former name;
  4. partial company number;
  5. token/prefix current-name match;
  6. token/prefix former-name match;
  7. weaker token match;
  8. fuzzy spelling match.
- Implement bounded Damerau–Levenshtein fuzzy matching:
  - 1–3 character tokens: no fuzzy edits;
  - 4–6 characters: one edit;
  - 7+ characters: up to two edits.
- Down-weight generic tokens and legal suffixes.
- Apply state/status filters without reordering remaining results.
- Add deterministic tie-breaking.
- Add match reasons.
- Add “Did you mean…?” suggestion generation for failed searches.
- Implement CSV serialisation with quoting and spreadsheet-formula protection.

### Required unit-test examples

| Query | Expected result |
|---|---|
| `Manthan Logistics Private Limited` | Five exact-name companies |
| `manthan logistics` | Same five without legal suffix |
| `Manthn Logistcs` | Manthan Logistics as similar-spelling matches |
| `Everline Foods Pvt Ltd` | Quillon Agro India Private Limited, former-name match |
| `everline foods private limited` | Same result after suffix canonicalisation |
| `U16488TG1997PTC100685` | Exactly one company |
| `u16488tg1997` | Partial company-number match |
| `zzzzqqqq` | No results |
| State filter | Only that state remains |
| Status filter | Only that status remains |
| Full CSV export | Header plus 600 rows |

### Exit criteria

- All search-core tests pass.
- Exact matches cannot be outranked by fuzzy matches in tests.
- Duplicate names are preserved.
- The ranking can be explained without referring to a library’s hidden behaviour.

### Verification

```bash
npm test -- search
npm test -- csv
```

### Suggested commit

```text
feat: implement explainable company search ranking
```

### AI-steering checkpoint

Before accepting AI-generated search code, ask:

- What happens with five identical names?
- What happens when a former name equals another company’s current name?
- Can `Private Limited` alone create a strong match?
- Can a fuzzy result outrank an exact company number?
- Are short words fuzzy-matched too aggressively?

Record any correction in the README or decision notes with the test that proved it.

---

## 6. Phase 3 — Interface

**Target:** 40 minutes

### Tasks

- Build the page shell:
  - FileSure-style header;
  - clear headline;
  - one dominant search input;
  - state and status filters;
  - reset action;
  - download actions;
  - fictional-dataset footer disclosure.
- Build result cards showing:
  - current legal name;
  - status badge;
  - full company number;
  - state;
  - incorporation date;
  - paid-up capital;
  - former name when present;
  - match reason;
  - copy-company-number action.
- Use a calm professional visual system:
  - navy/teal palette;
  - strong typography;
  - generous spacing;
  - status colour paired with text;
  - no decorative AI-style hero.
- Make the layout responsive:
  - phone-first stacking;
  - no horizontal scrolling;
  - company numbers never truncated;
  - touch targets at least 44 × 44 CSS pixels where practical.
- Render large result sets incrementally with “Show more”.

### Exit criteria

- A first-time visitor understands the page without instructions.
- Same-name companies are visually distinguishable.
- The page looks credible on phone and laptop widths.
- Result count and match reasons are visible.

### Verification

- Check approximately 360 px, 768 px, and desktop widths.
- Search the representative examples manually.
- Confirm no clipped company numbers.

### Suggested commit

```text
feat: build responsive company search interface
```

---

## 7. Phase 4 — States, filters, downloads, and URL

**Target:** 30 minutes

### Tasks

- Guided initial state with example searches.
- Loading and data-error states with retry.
- No-result state with recovery guidance and suggestion action.
- Symbols-only and very-long-input handling.
- Clear-query action.
- Individual filter clearing and full reset.
- Current-results CSV download with count in the label.
- Full-list CSV download for all 600 companies.
- Copy-company-number feedback and clipboard fallback.
- URL parameters for query, state, and status.
- Polite result-count announcements for assistive technology.

### Exit criteria

- Every SRS edge state has a deliberate UI.
- Download row counts match the visible result count or full list.
- Shared URLs restore the same search view.
- No state is a blank page or dead end.

### Verification

```bash
npm test
npm run build
```

Manual checks:

- nonsense query;
- very long query;
- symbols-only query;
- filters with no matches;
- CSV opened in a spreadsheet;
- keyboard-only flow.

### Suggested commit

```text
feat: add search states filters and CSV downloads
```

---

## 8. Phase 5 — Quality gate

**Target:** 30 minutes

### Tasks

- Add browser tests for critical journeys:
  - exact name;
  - misspelling;
  - former name;
  - company number;
  - filters;
  - no results;
  - downloads.
- Run accessibility checks.
- Test keyboard navigation and visible focus.
- Test 200% zoom.
- Test phone and desktop layouts.
- Check performance with broad searches.
- Fix defects in priority order:
  1. wrong company or ranking;
  2. broken filter/download;
  3. inaccessible control;
  4. mobile clipping;
  5. visual polish.

### Exit criteria

- Unit and browser tests pass.
- No critical accessibility violations remain.
- No horizontal scrolling on phone widths.
- Broad searches remain responsive.
- The production build succeeds.

### Verification

```bash
npm test
npm run test:e2e
npm run build
```

### Suggested commit

```text
test: verify search flows accessibility and responsive layout
```

---

## 9. Phase 6 — Deployment and public repository

**Target:** 30 minutes  
**Approval gate:** PP must explicitly approve pushing and deploying.

### Tasks

- Finalise README:
  - live link;
  - problem and product summary;
  - architecture;
  - search-ranking explanation;
  - how to run and test;
  - dataset note;
  - decisions and trade-offs;
  - known limitations.
- Confirm `.gitignore` excludes dependencies, build output, secrets, and local files.
- Push the public GitHub repository.
- Deploy to Vercel, Netlify, or GitHub Pages.
- Open the live link in a private/incognito window.
- Repeat representative searches on the deployed build.
- Verify both CSV downloads from the deployed build.
- Verify the repository is public and contains docs, tests, data, and `ai-chats`.

### Exit criteria

- Anyone can open the live page without sign-in.
- The deployed build behaves like the tested local build.
- README links are correct.
- No secret or private file is public.

### Suggested commit

```text
docs: add architecture decisions and submission guide
```

---

## 10. Phase 7 — AI chats, video, and submission

**Target:** 45–60 minutes

### AI-chat export

- List every AI conversation used for the task.
- Export each conversation genuinely and unedited as Markdown.
- Save exports in `ai-chats/`.
- Open every file and verify PP’s messages appear in full.
- Include share links where required, but do not rely on links alone.
- Do not ask AI to reconstruct or rewrite a chat.

### Video

Record approximately five minutes, maximum ten, with camera and screen share. Use a few paper points, not a script.

Cover:

1. What was built, demonstrated as a customer would use it.
2. One example from input to result.
3. How the parts connect.
4. Decisions made and alternatives rejected.
5. How AI was steered.
6. A real example of AI getting something wrong.
7. How the error was noticed and fixed.
8. What could go wrong and how it was checked.

### Final submission check

- [ ] Live link opens publicly.
- [ ] Repository is public.
- [ ] Code is fully pushed.
- [ ] `ai-chats` contains every conversation as unedited Markdown.
- [ ] Video is present and within the time limit.
- [ ] Search, filters, no-result state, and downloads work live.
- [ ] Submission is sent before 30 December 2026, 11:59 PM IST.

---

## 11. Test plan summary

| Area | Minimum evidence |
|---|---|
| Data | 600 rows, unique company numbers, valid dates/capital, duplicate names preserved |
| Exact search | Current name, former name, and company number examples pass |
| Fuzzy search | Representative misspellings return intended companies below exact matches |
| Ranking | Tier-order tests pass; deterministic ordering verified |
| Filters | State/status combinations return only matching records |
| Edge states | Empty, nonsense, symbols-only, very long, and filter-empty states checked |
| CSV | Current-results and full-list row counts and fields verified |
| Responsive | Phone, tablet, desktop, and 200% zoom checked |
| Accessibility | Labels, focus, contrast, live result count, keyboard flow checked |
| Deployment | Public link, incognito access, live search, and live downloads verified |

---

## 12. Risks and fallbacks

| Risk | Early signal | Fallback |
|---|---|---|
| Fuzzy search is too loose | Unrelated companies appear for nonsense or short queries | Tighten thresholds; require distinctive-token evidence; add failing tests first |
| Fuzzy search is too strict | Representative misspellings return nothing | Allow the SRS edit limits for medium/long tokens; check tokenisation |
| Duplicate names look like repeated UI | Cards appear identical at a glance | Strengthen company-number, state, status, date, and capital hierarchy |
| Broad search renders too much | Typing or scrolling lags | Incremental rendering; keep complete count/export separate |
| CSV opens incorrectly | Company numbers or dates change in spreadsheet | Preserve source strings; quote correctly; test in Excel/Sheets |
| Mobile layout clips identity data | Company number wraps badly or overflows | Stack metadata; allow controlled wrapping; reduce card density |
| Deployment is private or stale | Incognito link asks for sign-in or shows old build | Fix host settings; redeploy; verify cache-busted production URL |
| AI-chat export is incomplete | User messages missing from Markdown | Re-export genuinely; do not reconstruct; verify every file manually |
| Video sounds scripted | Reading from prepared text | Use bullet points only; explain from the working product |
| Deadline-day redesign | New feature ideas after quality gate | Freeze scope; only fix correctness, access, or submission blockers |

---

## 13. Live-interview readiness

If shortlisted, PP may be asked to change the page live with AI tools. Prepare by knowing:

- where normalisation lives;
- how ranking tiers are ordered;
- why fuzzy thresholds differ by word length;
- how filters preserve relevance order;
- how CSV export gets the complete result set;
- which tests prove exact-name, former-name, and company-number behaviour;
- how to add a filter, change a match label, or adjust ranking safely;
- what would change if the dataset grew to millions of records.

Likely live-change practice:

1. Add a new status or state filter value from data.
2. Change result-card information order.
3. Make former-name matches rank higher or lower.
4. Add a sort option.
5. Change the no-result suggestion behaviour.
6. Add a company-count summary by status.

For each change: state the intended behaviour, ask AI for a small patch, inspect the diff, run tests, and verify in the browser.

---

## 14. Definition of done

The build is done only when:

1. The public page searches by current name, former name, and company number.
2. Misspellings return sensible, clearly labelled results.
3. Exact matches outrank fuzzy matches.
4. Duplicate names remain separate and distinguishable.
5. State and status filters are exact.
6. Empty, invalid, very long, and no-result inputs are handled clearly.
7. Current-results and full-list CSV downloads are valid.
8. The page works on phone and laptop without sign-in.
9. Tests pass and the production build succeeds.
10. The public repository contains code, data, tests, and documentation.
11. `ai-chats` contains genuine unedited Markdown exports of every AI conversation.
12. The unscripted video is recorded.
13. The complete submission is sent before the deadline.
