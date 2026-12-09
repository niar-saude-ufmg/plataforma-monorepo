import { Alert, Button, Loading, RadioGroup } from '@niar/ui';
import { datasets, syntheticDataNotice } from './fixtures';
export type CatalogState = 'ready' | 'loading' | 'empty' | 'error';
type Props = { selected: string; onSelect: (id: string) => void; state: CatalogState; onRetry: () => void };
export function DatasetSelection({ selected, onSelect, state, onRetry }: Props) {
  const dataset = datasets.find(({ id }) => id === selected);
  return <div className="data-engineering__stack">
    <h2>Selecionar conjunto de dados</h2>
    <p>Escolha o conjunto do estudo. O assistente usará o projeto de pesquisa como contexto para planejar a engenharia de dados.</p>
    <Alert severity="info">{syntheticDataNotice}</Alert>
    {state === 'loading' && <Loading aria-label="Carregando catálogo demonstrativo" />}
    {state === 'empty' && <p>Nenhum conjunto disponível neste exemplo.</p>}
    {state === 'error' && <Alert severity="error" action={<Button size="small" onClick={onRetry}>Tentar novamente</Button>}>Falha simulada ao carregar o catálogo.</Alert>}
    {state === 'ready' && <>
      <RadioGroup label="Conjunto de dados" aria-label="Conjunto de dados" name="engineering-dataset" value={selected} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' } }}
        onChange={(e) => onSelect(e.target.value)} options={datasets.map(({ id, name }) => ({ value: id, label: name }))} />
      {dataset && <div><p>{dataset.name}</p><p>{dataset.description}</p></div>}
    </>}
  </div>;
}
