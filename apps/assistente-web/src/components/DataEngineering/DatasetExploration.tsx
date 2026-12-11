import { Alert, Checkbox, Table } from '@niar/ui';
import { datasets, schemas } from './fixtures';
import type { DatasetExplorationProps } from './DataEngineering.types';
export function DatasetExploration({ dataset, selected, onChange, texts }: DatasetExplorationProps) {
  const toggle = (key: string, checked: boolean) => onChange(checked ? [...selected, key] : selected.filter((value) => value !== key));
  return <div className="data-engineering__stack">
    <h2>{texts.title}</h2>
    <p>{texts.description}</p>
    <Alert severity="info">{texts.catalogNotice}</Alert>
    {!dataset ? <p>{texts.empty}</p>
      : <p className="data-engineering__subtitle">{datasets.find(({ id }) => id === dataset)?.name}</p>}
    {(schemas[dataset] ?? []).map((table) => <section key={table.name} className="data-engineering__stack">
      <h3>{table.name} · {table.description}</h3>
      <h4>{texts.structure}</h4>
      <div className="data-engineering__table"><Table size="small" sx={{ '& thead': { backgroundColor: 'var(--niar-colors-neutral-light)' } }} aria-label={`Estrutura de ${table.name}`} rows={table.columns} columns={[
        { key: 'name', label: texts.columns.name }, { key: 'type', label: texts.columns.type }, { key: 'key', label: texts.columns.key }, { key: 'description', label: texts.columns.description },
      ]} border={false} /></div>
      <h4>{texts.preview(table.samples.length)}</h4>
      <div className="data-engineering__table"><Table size="small" sx={{ '& thead': { backgroundColor: 'var(--niar-colors-neutral-light)' } }} aria-label={`Amostras sintéticas de ${table.name}`} rows={table.samples}
        columns={table.columns.map(({ name }) => ({ key: name, label: name }))} border={false} /></div>
      <details><summary>{texts.select}</summary>
        <div className="data-engineering__selection">
          <Checkbox label={texts.useTable(table.name)} checked={selected.includes(table.name)} onChange={(e) => toggle(table.name, e.target.checked)} />
          {table.columns.map(({ name }) => <Checkbox key={name} label={texts.useColumn(table.name, name)} checked={selected.includes(`${table.name}.${name}`)} onChange={(e) => toggle(`${table.name}.${name}`, e.target.checked)} />)}
        </div>
      </details>
    </section>)}
  </div>;
}
