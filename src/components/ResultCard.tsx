import type { ReactNode } from 'react';
import { companyType, formatCapital, formatDate, formatExactRupees } from '../format';
import { tokeniseName } from '../search/normalise';
import type { SearchResult } from '../types';
import { CalendarIcon, CheckIcon, ChevronIcon, CopyIcon, MapPinIcon } from './Icons';

type ResultCardProps = {
  result: SearchResult;
  query: string;
  expanded: boolean;
  copied: boolean;
  onToggle: () => void;
  onCopy: (companyNumber: string) => void;
};

function statusClass(status: string): string {
  return status.toLowerCase().replace(/\s+/g, '-');
}

function highlightName(name: string, query: string): ReactNode {
  const tokens = tokeniseName(query).filter((token) => token.length >= 3 && token !== 'private' && token !== 'limited');
  if (tokens.length === 0) return name;

  const pattern = new RegExp(`(${tokens.map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  const parts = name.split(pattern);
  return parts.map((part, index) =>
    tokens.some((token) => part.toLowerCase() === token) ? <mark key={index}>{part}</mark> : part,
  );
}

export function ResultCard({ result, query, expanded, copied, onToggle, onCopy }: ResultCardProps) {
  const { company, matchReason } = result;

  return (
    <article className="result-card">
      <div className="result-card__topline">
        <span className={`status-badge status-badge--${statusClass(company.status)}`}>
          <span className="status-dot" aria-hidden="true" />
          {company.status}
        </span>
        <span className="match-reason">{matchReason}</span>
      </div>

      <h3>{highlightName(company.name, query)}</h3>

      {company.oldName && (
        <p className="former-name">
          <span>Former name</span>
          {company.oldName}
        </p>
      )}

      <div className="company-number-row">
        <div>
          <span className="field-label">Company number</span>
          <code>{company.companyNumber}</code>
        </div>
        <button
          className="icon-button"
          type="button"
          onClick={() => onCopy(company.companyNumber)}
          aria-label={`Copy company number ${company.companyNumber}`}
          title="Copy company number"
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
        </button>
      </div>

      <dl className="result-meta">
        <div>
          <dt>
            <MapPinIcon /> State
          </dt>
          <dd>{company.state}</dd>
        </div>
        <div>
          <dt>
            <CalendarIcon /> Incorporated
          </dt>
          <dd>{formatDate(company.incorporated)}</dd>
        </div>
        <div>
          <dt>Paid-up capital</dt>
          <dd>{formatCapital(company.paidUpCapitalInr)}</dd>
        </div>
      </dl>

      <button className="details-toggle" type="button" onClick={onToggle} aria-expanded={expanded}>
        {expanded ? 'Hide identity details' : 'Show identity details'}
        <ChevronIcon className={expanded ? 'chevron chevron--open' : 'chevron'} />
      </button>

      {expanded && (
        <div className="identity-details">
          <div>
            <span>Company type</span>
            <strong>{companyType(company.companyNumber)}</strong>
          </div>
          <div>
            <span>Exact paid-up capital</span>
            <strong>{formatExactRupees(company.paidUpCapitalInr)}</strong>
          </div>
          <div>
            <span>Incorporation date</span>
            <strong>
              {formatDate(company.incorporated)} ({company.incorporated})
            </strong>
          </div>
          <div>
            <span>Why this matched</span>
            <strong>{matchReason}</strong>
          </div>
        </div>
      )}
    </article>
  );
}
