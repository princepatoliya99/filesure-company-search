import { describe, expect, it } from 'vitest';
import { companies, datasetStats, parseCompanies, stateOptions, statusOptions } from '../src/data/companies';

describe('company dataset', () => {
  it('loads all 600 supplied companies', () => {
    expect(companies).toHaveLength(600);
    expect(datasetStats.total).toBe(600);
  });

  it('preserves duplicate names while keeping company numbers unique', () => {
    expect(datasetStats.uniqueNames).toBe(424);
    expect(new Set(companies.map((company) => company.companyNumber)).size).toBe(600);
    expect(companies.filter((company) => company.name === 'Manthan Logistics Private Limited')).toHaveLength(5);
  });

  it('derives filter options from the dataset', () => {
    expect(stateOptions).toHaveLength(10);
    expect(statusOptions).toEqual(['Active', 'Amalgamated', 'Strike Off', 'Under Liquidation']);
  });

  it('rejects duplicate company numbers', () => {
    const csv = [
      'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr',
      'U12345MH2020PTC000001,Example Private Limited,,Maharashtra,2020-01-01,Active,100000',
      'U12345MH2020PTC000001,Other Private Limited,,Maharashtra,2020-01-01,Active,100000',
    ].join('\n');
    expect(() => parseCompanies(csv)).toThrow(/Duplicate company number/);
  });
});
