import { Alert, Checkbox, Table } from '@niar/ui';
import { datasets, schemas, syntheticDataNotice } from './fixtures';
type Props = { dataset: string; selected: string[]; onChange: (selected: string[]) => void };
export function DatasetExploration({ dataset, selected, onChange }: Props) {
  const toggle = (key: string, checked: boolean) => onChange(checked ? [...selected, key] : selected.filter((value) => value !== key));
  return <div className="data-engineering__stack">
    <h2>Explorar dados</h2>
    <p>Revise as tabelas, os atributos e as amostras do conjunto selecionado antes de refinar o planejamento.</p>
    <Alert severity="info">{syntheticDataNotice}</Alert>
    {!dataset ? <p>Selecione um conjunto para explorar suas tabelas. Você pode continuar mesmo sem seleção nesta prévia.</p>
      : <p className="data-engineering__subtitle">{datasets.find(({ id }) => id === dataset)?.name}</p>}
    {(schemas[dataset] ?? []).map((table) => <section key={table.name} className="data-engineering__stack">
      <h3>{table.name} · {table.description}</h3>
      <h4>Estrutura</h4>
      <div className="data-engineering__table"><Table size="small" sx={{ '& thead': { backgroundColor: 'var(--niar-colors-neutral-light)' } }} aria-label={`Estrutura de ${table.name}`} rows={table.columns} columns={[
        { key: 'name', label: 'Coluna' }, { key: 'type', label: 'Tipo' }, { key: 'key', label: 'Chaves' }, { key: 'description', label: 'Descrição' },
      ]} border={false} /></div>
      <h4>Prévia · {table.samples.length} linhas sintéticas</h4>
      <div className="data-engineering__table"><Table size="small" sx={{ '& thead': { backgroundColor: 'var(--niar-colors-neutral-light)' } }} aria-label={`Amostras sintéticas de ${table.name}`} rows={table.samples}
        columns={table.columns.map(({ name }) => ({ key: name, label: name }))} border={false} /></div>
      <details><summary>Selecionar tabelas e atributos para o planejamento</summary>
        <div className="data-engineering__selection">
          <Checkbox label={`Usar tabela ${table.name}`} checked={selected.includes(table.name)} onChange={(e) => toggle(table.name, e.target.checked)} />
          {table.columns.map(({ name }) => <Checkbox key={name} label={`Usar ${table.name}.${name}`} checked={selected.includes(`${table.name}.${name}`)} onChange={(e) => toggle(`${table.name}.${name}`, e.target.checked)} />)}
        </div>
      </details>
    </section>)}
  </div>;
}
