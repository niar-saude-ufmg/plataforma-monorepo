import { useId } from 'react';
import { Icon } from '@niar/ui';
import './VerificationResults.scss';

export type VerificationResult = {
  id: string;
  title: string;
  description?: string;
  status: 'passed' | 'warning' | 'failed';
};

export type VerificationResultsProps = {
  title: string;
  items: VerificationResult[];
  statusLabels?: Record<VerificationResult['status'], string>;
  statusPosition?: 'before' | 'after';
};

/** Presentation only: each step maps its API response into these results. */
export function VerificationResults({ title, items, statusPosition = 'before', statusLabels = { passed: 'Aprovado', warning: 'Atenção', failed: 'Falha' } }: VerificationResultsProps) {
  const titleId = useId();
  return <section className="verification-results" aria-labelledby={titleId}>
    <h3 id={titleId}>{title}</h3>
    <ul>
      {items.map((item) => <li key={item.id} className={`verification-results__item verification-results__item--${item.status}`}>
        <span className="verification-results__icon" aria-hidden="true">
          {item.status === 'warning' ? '!' : <Icon name={item.status === 'passed' ? 'check' : 'close'} fontSize="small" />}
        </span>
        <div><p>{statusPosition === 'before'
          ? <><span className="verification-results__status">{statusLabels[item.status]}: </span>{item.title}</>
          : <>{item.title}<span className="verification-results__status"> · {statusLabels[item.status]}</span></>}</p>
          {item.description && <p className="verification-results__description">{item.description}</p>}
        </div>
      </li>)}
    </ul>
  </section>;
}
