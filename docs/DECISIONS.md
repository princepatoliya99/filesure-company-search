# Decision log

## D1. Static architecture instead of a backend

The dataset contains 600 records. Client-side search is instant, reliable, free to host, and easy to explain. A backend would add deployment and API failure modes without improving search correctness.

## D2. Custom ranking instead of a fuzzy-search library

FileSure assesses architecture and live change ability. A pure search module with explicit tiers, thresholds, and match reasons is easier to test and modify than a black-box relevance score.

## D3. Exact duplicate query returns near-twins after exact matches

Searching `Manthan Logistics Private Limited` returns the five exact-name companies first, followed by near-twins such as `Manthan Logistics Limited` and `Manthan Logistics India Private Limited`. This preserves exact-match priority while helping users distinguish similar entities. Tests assert the first five are exact rather than pretending near-twins do not exist.

## D4. Both CSV downloads

The brief says “Download the company list (CSV)”. The UI provides both current-results download with a count and full-list download for all 600 companies, removing ambiguity.

## D5. Former-name and fuzzy matches are labelled

A result that looks unrelated destroys trust. Former-name and similar-spelling matches therefore explain themselves on the card.

## D6. No analytics or tracking

The assignment does not require behavioural data. Search queries stay in the browser.
