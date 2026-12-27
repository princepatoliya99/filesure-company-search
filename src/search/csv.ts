import type { Company } from '../types';

export const CSV_HEADERS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const;

function escapeCsvCell(value: string | number): string {
  let text = String(value);
  // Prevent spreadsheet formula execution when a future dataset contains a
  // value beginning with =, +, -, @, tab, or carriage return.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function companiesToCsv(companies: Company[]): string {
  const rows = companies.map((company) =>
    [
      company.companyNumber,
      company.name,
      company.oldName ?? '',
      company.state,
      company.incorporated,
      company.status,
      company.paidUpCapitalInr,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [CSV_HEADERS.join(','), ...rows].join('\n') + '\n';
}

export function downloadCsv(filename: string, companies: Company[]): void {
  const blob = new Blob([companiesToCsv(companies)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
