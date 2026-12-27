import { describe, expect, it } from 'vitest';
import { companies } from '../src/data/companies';
import { getDidYouMean, getSearchSuggestions, searchCompanies } from '../src/search/searchCompanies';
import type { CompanyStatus } from '../src/types';

function search(query: string, state: string | null = null, status: CompanyStatus | null = null) {
  return searchCompanies(companies, { query, state, status });
}

describe('company search', () => {
  it('returns all five exact duplicate-name companies', () => {
    const results = search('Manthan Logistics Private Limited');
    expect(results.slice(0, 5)).toHaveLength(5);
    expect(results.slice(0, 5).every((result) => result.tier === 2)).toBe(true);
    expect(new Set(results.slice(0, 5).map((result) => result.company.companyNumber)).size).toBe(5);
    expect(results.length).toBeGreaterThan(5); // Near-twins follow the exact matches.
  });

  it('finds companies when the legal suffix is omitted', () => {
    const results = search('manthan logistics');
    expect(results.filter((result) => result.company.name === 'Manthan Logistics Private Limited')).toHaveLength(5);
    expect(results[0].matchReason).toBe('Name match');
  });

  it('tolerates spelling mistakes and labels them', () => {
    const results = search('Manthn Logistcs');
    expect(results.length).toBeGreaterThanOrEqual(5);
    expect(results.slice(0, 6).filter((result) => result.company.name === 'Manthan Logistics Private Limited')).toHaveLength(5);
    expect(results[0].matchReason).toBe('Similar spelling');
  });

  it('finds a renamed company by former name', () => {
    const results = search('Everline Foods Pvt Ltd');
    expect(results[0].company.name).toBe('Quillon Agro India Private Limited');
    expect(results[0].company.oldName).toBe('Everline Foods Pvt Ltd');
    expect(results[0].matchReason).toBe('Matched former name');
  });

  it('canonicalises Pvt Ltd and Private Limited', () => {
    const results = search('everline foods private limited');
    expect(results[0].company.companyNumber).toBe('U91543WB1991PTC100411');
  });

  it('returns exactly one company for a full company number', () => {
    const results = search('U16488TG1997PTC100685');
    expect(results).toHaveLength(1);
    expect(results[0].tier).toBe(1);
    expect(results[0].matchReason).toBe('Exact company number');
  });

  it('finds partial company numbers in lower case', () => {
    const results = search('u16488tg1997');
    expect(results[0].company.companyNumber).toBe('U16488TG1997PTC100685');
    expect(results[0].matchReason).toBe('Company number match');
  });

  it('applies state and status filters exactly', () => {
    const byState = search('Manthan Logistics', 'Telangana');
    expect(byState).toHaveLength(2);
    expect(byState.every((result) => result.company.state === 'Telangana')).toBe(true);

    const byStatus = search('Manthan Logistics', null, 'Active');
    expect(byStatus).toHaveLength(4);
    expect(byStatus.every((result) => result.company.status === 'Active')).toBe(true);
  });

  it('does not treat legal suffix alone as a company search', () => {
    expect(search('Private Limited')).toEqual([]);
    expect(search('!!!')).toEqual([]);
  });

  it('returns no results for nonsense and can suggest a close name', () => {
    expect(search('zzzzqqqq')).toEqual([]);
    expect(getDidYouMean(companies, 'Manthan Logistcsxyz')).toContain('Manthan Logistics');
  });

  it('provides autocomplete suggestions', () => {
    const suggestions = getSearchSuggestions(companies, 'Everline Foods');
    expect(suggestions.some((suggestion) => suggestion.label === 'Everline Foods Pvt Ltd')).toBe(true);
  });

  it('is deterministic', () => {
    const first = search('Manthan Logistics').map((result) => result.company.companyNumber);
    const second = search('Manthan Logistics').map((result) => result.company.companyNumber);
    expect(second).toEqual(first);
  });
});
