const LEGAL_TOKEN_MAP: Record<string, string> = {
  pvt: 'private',
  ltd: 'limited',
};

export function normaliseName(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => LEGAL_TOKEN_MAP[token] ?? token)
    .join(' ');
}

export function tokeniseName(value: string): string[] {
  const normalised = normaliseName(value);
  return normalised ? normalised.split(' ') : [];
}

export function normaliseCompanyNumber(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function isLegalSuffixOnly(value: string): boolean {
  const tokens = tokeniseName(value);
  return tokens.length > 0 && tokens.every((token) => token === 'private' || token === 'limited');
}

export function hasMeaningfulSearchText(value: string): boolean {
  return /[a-z0-9]/i.test(value);
}
