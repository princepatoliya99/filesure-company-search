import { describe, expect, it } from 'vitest';
import { companies } from '../src/data/companies';
import { companiesToCsv } from '../src/search/csv';

describe('CSV export', () => {
  it('exports the full list with header plus 600 rows', () => {
    const csv = companiesToCsv(companies);
    const lines = csv.trimEnd().split('\n');
    expect(lines).toHaveLength(601);
    expect(lines[0]).toBe('company_number,name,old_name,state,incorporated,status,paid_up_capital_inr');
  });

  it('quotes commas and protects spreadsheet formulas', () => {
    const csv = companiesToCsv([
      {
        companyNumber: 'U12345MH2020PTC000001',
        name: '=Example, Private Limited',
        oldName: null,
        state: 'Maharashtra',
        incorporated: '2020-01-01',
        status: 'Active',
        paidUpCapitalInr: 100000,
      },
    ]);
    expect(csv).toContain('"\'=Example, Private Limited"');
  });
});
