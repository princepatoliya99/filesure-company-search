import type { Company, MatchReason, SearchRequest, SearchResult, SearchSuggestion } from '../types';
import {
  hasMeaningfulSearchText,
  isLegalSuffixOnly,
  normaliseCompanyNumber,
  normaliseName,
  tokeniseName,
} from './normalise';

const LEGAL_TOKENS = new Set(['private', 'limited']);
const GENERIC_TOKENS = new Set([
  'india',
  'industries',
  'industry',
  'solutions',
  'technologies',
  'technology',
  'trading',
  'foods',
  'food',
  'agro',
  'textiles',
  'chemicals',
  'healthcare',
  'logistics',
  'steels',
  'steel',
  'infra',
  'infrastructure',
  'packaging',
  'electricals',
  'software',
  'services',
  'enterprises',
  'company',
]);

type TokenMatch = {
  score: number;
  kind: 'exact' | 'prefix' | 'substring' | 'fuzzy' | 'none';
  edits: number;
};

type FieldMatch = {
  tier: number;
  score: number;
  reason: MatchReason;
};

function maxEdits(token: string): number {
  if (token.length <= 3) return 0;
  if (token.length <= 6) return 1;
  return 2;
}

export function damerauLevenshtein(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const distance = Array.from({ length: rows }, () => Array<number>(cols).fill(0));

  for (let i = 0; i < rows; i += 1) distance[i][0] = i;
  for (let j = 0; j < cols; j += 1) distance[0][j] = j;

  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      distance[i][j] = Math.min(
        distance[i - 1][j] + 1,
        distance[i][j - 1] + 1,
        distance[i - 1][j - 1] + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        distance[i][j] = Math.min(distance[i][j], distance[i - 2][j - 2] + cost);
      }
    }
  }

  return distance[a.length][b.length];
}

function tokenWeight(token: string): number {
  if (LEGAL_TOKENS.has(token)) return 0.18;
  if (GENERIC_TOKENS.has(token)) return 0.55;
  return 1;
}

function matchToken(queryToken: string, candidateToken: string): TokenMatch {
  if (queryToken === candidateToken) return { score: 100, kind: 'exact', edits: 0 };

  if (queryToken.length >= 3 && candidateToken.startsWith(queryToken)) {
    return { score: 84, kind: 'prefix', edits: 0 };
  }
  if (candidateToken.length >= 4 && queryToken.startsWith(candidateToken)) {
    return { score: 72, kind: 'prefix', edits: 0 };
  }
  if (queryToken.length >= 4 && candidateToken.includes(queryToken)) {
    return { score: 64, kind: 'substring', edits: 0 };
  }

  const allowed = maxEdits(queryToken);
  if (allowed === 0) return { score: 0, kind: 'none', edits: Number.POSITIVE_INFINITY };

  const edits = damerauLevenshtein(queryToken, candidateToken);
  const lengthDifference = Math.abs(queryToken.length - candidateToken.length);
  const sharesStart = queryToken[0] === candidateToken[0] || queryToken.slice(0, 2) === candidateToken.slice(0, 2);

  if (edits <= allowed && lengthDifference <= allowed && sharesStart) {
    return { score: 78 - edits * 13, kind: 'fuzzy', edits };
  }

  return { score: 0, kind: 'none', edits };
}

function bestTokenMatch(queryToken: string, candidateTokens: string[]): TokenMatch {
  let best: TokenMatch = { score: 0, kind: 'none', edits: Number.POSITIVE_INFINITY };
  for (const candidateToken of candidateTokens) {
    const match = matchToken(queryToken, candidateToken);
    if (match.score > best.score) best = match;
    if (best.score === 100) break;
  }
  return best;
}

function scoreNameField(
  query: string,
  queryTokens: string[],
  fieldValue: string | null,
  fieldKind: 'current' | 'former',
): FieldMatch | null {
  if (!fieldValue) return null;

  const normalisedField = normaliseName(fieldValue);
  const fieldTokens = tokeniseName(fieldValue);
  const distinctiveQueryTokens = queryTokens.filter((token) => !LEGAL_TOKENS.has(token));

  if (distinctiveQueryTokens.length === 0) return null;

  if (query === normalisedField) {
    return fieldKind === 'current'
      ? { tier: 2, score: 1000, reason: 'Exact name match' }
      : { tier: 3, score: 960, reason: 'Matched former name' };
  }

  const matches = distinctiveQueryTokens.map((token) => ({
    token,
    match: bestTokenMatch(token, fieldTokens),
  }));

  // A multi-word search must account for every distinctive word. This is the
  // main guard against plausible-looking false positives.
  if (matches.some(({ match }) => match.kind === 'none')) return null;

  const weightedScore =
    matches.reduce((sum, { token, match }) => sum + match.score * tokenWeight(token), 0) /
    matches.reduce((sum, { token }) => sum + tokenWeight(token), 0);

  const legalQueryTokens = queryTokens.filter((token) => LEGAL_TOKENS.has(token));
  const legalMatches = legalQueryTokens.filter((token) => fieldTokens.includes(token)).length;
  const legalBonus = legalQueryTokens.length === 0 ? 0 : (legalMatches / legalQueryTokens.length) * 18;
  const startsWithBonus = normalisedField.startsWith(query) ? 35 : 0;
  const extraDistinctiveTokens = fieldTokens.filter(
    (token) => !LEGAL_TOKENS.has(token) && !distinctiveQueryTokens.includes(token),
  ).length;
  const extraTokenPenalty = extraDistinctiveTokens * 14;
  const hasFuzzy = matches.some(({ match }) => match.kind === 'fuzzy');
  const hasPrefixOrSubstring = matches.some(
    ({ match }) => match.kind === 'prefix' || match.kind === 'substring',
  );
  const allExact = matches.every(({ match }) => match.kind === 'exact');

  if (hasFuzzy) {
    return {
      tier: 8,
      score: 420 + weightedScore + legalBonus - extraTokenPenalty,
      reason: 'Similar spelling',
    };
  }

  if (hasPrefixOrSubstring) {
    return {
      tier: 7,
      score: 560 + weightedScore + legalBonus + startsWithBonus - extraTokenPenalty,
      reason: fieldKind === 'current' ? 'Name match' : 'Former-name match',
    };
  }

  if (allExact) {
    return fieldKind === 'current'
      ? { tier: 5, score: 760 + weightedScore + legalBonus + startsWithBonus - extraTokenPenalty, reason: 'Name match' }
      : { tier: 6, score: 700 + weightedScore + legalBonus + startsWithBonus - extraTokenPenalty, reason: 'Former-name match' };
  }

  return null;
}

function scoreCompanyNumber(query: string, company: Company): FieldMatch | null {
  const normalisedQuery = normaliseCompanyNumber(query);
  const companyNumber = normaliseCompanyNumber(company.companyNumber);

  if (normalisedQuery.length < 4 || !/\d/.test(normalisedQuery)) return null;

  if (normalisedQuery === companyNumber) {
    return { tier: 1, score: 2000, reason: 'Exact company number' };
  }
  if (companyNumber.startsWith(normalisedQuery)) {
    return { tier: 4, score: 1250 + normalisedQuery.length, reason: 'Company number match' };
  }
  if (companyNumber.includes(normalisedQuery)) {
    return { tier: 4, score: 1180 + normalisedQuery.length, reason: 'Company number match' };
  }
  if (normalisedQuery.length === companyNumber.length && damerauLevenshtein(normalisedQuery, companyNumber) === 1) {
    return { tier: 8, score: 430, reason: 'Close company number' };
  }
  return null;
}

function compareResults(a: SearchResult, b: SearchResult): number {
  if (a.tier !== b.tier) return a.tier - b.tier;
  if (b.score !== a.score) return b.score - a.score;
  const nameOrder = a.company.name.localeCompare(b.company.name);
  if (nameOrder !== 0) return nameOrder;
  const stateOrder = a.company.state.localeCompare(b.company.state);
  if (stateOrder !== 0) return stateOrder;
  const dateOrder = b.company.incorporated.localeCompare(a.company.incorporated);
  if (dateOrder !== 0) return dateOrder;
  return a.company.companyNumber.localeCompare(b.company.companyNumber);
}

function applyFilters(companies: Company[], request: SearchRequest): Company[] {
  return companies.filter((company) => {
    if (request.state && company.state !== request.state) return false;
    if (request.status && company.status !== request.status) return false;
    return true;
  });
}

export function searchCompanies(companies: Company[], request: SearchRequest): SearchResult[] {
  const filtered = applyFilters(companies, request);
  const rawQuery = request.query.trim();

  if (!rawQuery) {
    return filtered
      .map((company) => ({ company, tier: 0, score: 0, matchReason: 'Matches filters' as const }))
      .sort(compareResults);
  }

  if (!hasMeaningfulSearchText(rawQuery) || isLegalSuffixOnly(rawQuery)) return [];

  const query = normaliseName(rawQuery);
  const queryTokens = tokeniseName(rawQuery);
  const results: SearchResult[] = [];

  for (const company of filtered) {
    const candidates = [
      scoreCompanyNumber(rawQuery, company),
      scoreNameField(query, queryTokens, company.name, 'current'),
      scoreNameField(query, queryTokens, company.oldName, 'former'),
    ].filter((candidate): candidate is FieldMatch => candidate !== null);

    if (candidates.length === 0) continue;
    candidates.sort((a, b) => a.tier - b.tier || b.score - a.score);
    const best = candidates[0];
    results.push({ company, tier: best.tier, score: best.score, matchReason: best.reason });
  }

  // A one-character company-number error is only a fallback. If an exact or
  // partial number exists, do not mix close numbers into the result set.
  const hasStrongCompanyNumber = results.some((result) => result.tier <= 4 && result.matchReason.includes('company number'));
  const visibleResults = hasStrongCompanyNumber
    ? results.filter((result) => result.matchReason !== 'Close company number')
    : results;

  return visibleResults.sort(compareResults);
}

function suggestionScore(queryTokens: string[], candidate: string): number {
  const candidateTokens = tokeniseName(candidate).filter((token) => !LEGAL_TOKENS.has(token));
  const distinctiveQueryTokens = queryTokens.filter((token) => !LEGAL_TOKENS.has(token));
  if (distinctiveQueryTokens.length === 0 || candidateTokens.length === 0) return 0;

  const scores = distinctiveQueryTokens.map((token) => {
    const direct = bestTokenMatch(token, candidateTokens).score;
    if (direct > 0) return direct;
    let bestPrefix = 0;
    for (const candidateToken of candidateTokens) {
      let prefix = 0;
      while (prefix < Math.min(token.length, candidateToken.length) && token[prefix] === candidateToken[prefix]) prefix += 1;
      bestPrefix = Math.max(bestPrefix, prefix);
    }
    return bestPrefix >= 5 ? 56 : 0;
  });
  if (scores.some((score) => score === 0)) {
    // Still allow a suggestion when most of a longer query is recognisable.
    const matched = scores.filter((score) => score > 0).length;
    if (matched / scores.length < 0.66) return 0;
  }
  return scores.reduce((sum, score) => sum + score, 0) / scores.length;
}

export function getDidYouMean(companies: Company[], query: string): string | null {
  const queryTokens = tokeniseName(query);
  if (queryTokens.length === 0 || isLegalSuffixOnly(query)) return null;

  const candidates = new Map<string, number>();
  for (const company of companies) {
    for (const name of [company.name, company.oldName]) {
      if (!name) continue;
      const score = suggestionScore(queryTokens, name);
      if (score > (candidates.get(name) ?? 0)) candidates.set(name, score);
    }
  }

  const [best] = [...candidates.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return best && best[1] >= 52 ? best[0] : null;
}

export function getSearchSuggestions(companies: Company[], query: string, limit = 6): SearchSuggestion[] {
  const trimmed = query.trim();
  if (trimmed.length < 2 || isLegalSuffixOnly(trimmed)) return [];

  const queryTokens = tokeniseName(trimmed);
  const normalisedNumber = normaliseCompanyNumber(trimmed);
  const scored = new Map<string, SearchSuggestion & { score: number }>();

  const add = (suggestion: SearchSuggestion, score: number) => {
    const key = `${suggestion.kind}:${suggestion.label.toLowerCase()}`;
    const existing = scored.get(key);
    if (!existing || score > existing.score) scored.set(key, { ...suggestion, score });
  };

  for (const company of companies) {
    if (normalisedNumber.length >= 4 && /\d/.test(normalisedNumber)) {
      if (company.companyNumber.startsWith(normalisedNumber)) {
        add({ label: company.companyNumber, kind: 'Company number' }, 120);
      } else if (company.companyNumber.includes(normalisedNumber)) {
        add({ label: company.companyNumber, kind: 'Company number' }, 100);
      }
    }

    const currentScore = suggestionScore(queryTokens, company.name);
    if (currentScore >= 62) add({ label: company.name, kind: 'Current name' }, currentScore);
    if (company.oldName) {
      const formerScore = suggestionScore(queryTokens, company.oldName);
      if (formerScore >= 62) add({ label: company.oldName, kind: 'Former name' }, formerScore - 2);
    }
  }

  return [...scored.values()]
    .sort((a, b) => b.score - a.score || a.label.localeCompare(b.label))
    .slice(0, limit)
    .map(({ label, kind }) => ({ label, kind }));
}
