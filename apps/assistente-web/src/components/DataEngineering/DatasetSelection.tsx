import { Alert, Button, Loading, RadioGroup } from '@niar/ui';
import { datasets } from './fixtures';
import type { DatasetSelectionProps } from './DataEngineering.types';
export function DatasetSelection({ selected, onSelect, state, onRetry, texts }: DatasetSelectionProps) {
  const dataset = datasets.find(({ id }) => id === selected);
  return <div className="data-engineering__stack">
    <h2>{texts.title}</h2>
    <p>{texts.description}</p>
    <Alert severity="info">{texts.catalogNotice}</Alert>
    {state === 'loading' && <Loading aria-label={texts.loading} />}
    {state === 'empty' && <p>{texts.empty}</p>}
    {state === 'error' && <Alert severity="error" action={<Button size="small" onClick={onRetry}>{texts.retry}</Button>}>{texts.error}</Alert>}
    {state === 'ready' && <>
      <RadioGroup label={texts.datasetLabel} aria-label={texts.datasetLabel} name="engineering-dataset" value={selected} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' } }}
        onChange={(e) => onSelect(e.target.value)} options={datasets.map(({ id, name }) => ({ value: id, label: name }))} />
      {dataset && <div><p>{dataset.name}</p><p>{dataset.description}</p></div>}
    </>}
  </div>;
}
