export const COMPANY_STATUSES = [
  'Active',
  'Amalgamated',
  'Strike Off',
  'Under Liquidation',
] as const;

export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

export type Company = {
  companyNumber: string;
  name: string;
  oldName: string | null;
  state: string;
  incorporated: string;
  status: CompanyStatus;
  paidUpCapitalInr: number;
};

export type MatchReason =
  | 'Exact company number'
  | 'Exact name match'
  | 'Matched former name'
  | 'Company number match'
  | 'Close company number'
  | 'Name match'
  | 'Former-name match'
  | 'Similar spelling'
  | 'Matches filters';

export type SearchResult = {
  company: Company;
  tier: number;
  score: number;
  matchReason: MatchReason;
};

export type SearchRequest = {
  query: string;
  state: string | null;
  status: CompanyStatus | null;
};

export type SearchSuggestion = {
  label: string;
  kind: 'Current name' | 'Former name' | 'Company number';
};
