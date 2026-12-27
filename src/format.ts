export function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatCapital(value: number): string {
  if (value >= 10_000_000) {
    const crore = value / 10_000_000;
    return `₹${crore.toFixed(crore % 1 === 0 ? 0 : 2)} crore`;
  }
  if (value >= 100_000) {
    const lakh = value / 100_000;
    return `₹${lakh.toFixed(lakh % 1 === 0 ? 0 : 2)} lakh`;
  }
  return `₹${value.toLocaleString('en-IN')}`;
}

export function formatExactRupees(value: number): string {
  return `₹${value.toLocaleString('en-IN')}`;
}

export function companyType(companyNumber: string): string {
  const code = companyNumber.slice(12, 15);
  if (code === 'PTC') return 'Private company';
  if (code === 'PLC') return 'Public company';
  return 'Company';
}
