import csvText from '../../data/companies.csv?raw';
import { COMPANY_STATUSES, type Company, type CompanyStatus } from '../types';

export const EXPECTED_HEADERS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const;

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field.replace(/\r$/, ''));
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ''));
    rows.push(row);
  }

  return rows.filter((candidate) => candidate.some((value) => value.trim() !== ''));
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseCompanies(text: string): Company[] {
  const rows = parseCsv(text);
  if (rows.length === 0) throw new Error('Company dataset is empty.');

  const [headers, ...dataRows] = rows;
  if (headers.join(',') !== EXPECTED_HEADERS.join(',')) {
    throw new Error(`Unexpected company dataset headers: ${headers.join(', ')}`);
  }

  const seenCompanyNumbers = new Set<string>();

  return dataRows.map((values, index) => {
    const rowNumber = index + 2;
    if (values.length !== EXPECTED_HEADERS.length) {
      throw new Error(`Row ${rowNumber} has ${values.length} fields; expected ${EXPECTED_HEADERS.length}.`);
    }

    const [companyNumber, name, oldName, state, incorporated, status, capital] = values.map((value) => value.trim());

    if (!companyNumber || !name || !state || !incorporated || !status || !capital) {
      throw new Error(`Row ${rowNumber} is missing a required field.`);
    }
    if (seenCompanyNumbers.has(companyNumber)) {
      throw new Error(`Duplicate company number ${companyNumber} on row ${rowNumber}.`);
    }
    seenCompanyNumbers.add(companyNumber);

    if (!isValidIsoDate(incorporated)) {
      throw new Error(`Row ${rowNumber} has an invalid incorporation date: ${incorporated}`);
    }
    if (!COMPANY_STATUSES.includes(status as CompanyStatus)) {
      throw new Error(`Row ${rowNumber} has an unknown status: ${status}`);
    }
    if (!/^\d+$/.test(capital)) {
      throw new Error(`Row ${rowNumber} has invalid paid-up capital: ${capital}`);
    }

    return {
      companyNumber,
      name,
      oldName: oldName || null,
      state,
      incorporated,
      status: status as CompanyStatus,
      paidUpCapitalInr: Number(capital),
    };
  });
}

export const companies: Company[] = parseCompanies(csvText);

export const stateOptions = [...new Set(companies.map((company) => company.state))].sort((a, b) =>
  a.localeCompare(b),
);

export const statusOptions = [...COMPANY_STATUSES];

export const datasetStats = {
  total: companies.length,
  formerNames: companies.filter((company) => company.oldName).length,
  states: stateOptions.length,
  active: companies.filter((company) => company.status === 'Active').length,
  uniqueNames: new Set(companies.map((company) => company.name.toLowerCase())).size,
};
