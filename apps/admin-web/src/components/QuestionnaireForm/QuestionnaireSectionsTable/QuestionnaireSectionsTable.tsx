import type { QuestionnaireSection } from '@niar/contracts';
import { Button, Table, type TableProps } from '@niar/ui';
import '../QuestionnaireForm.scss';

export type QuestionnaireSectionsTableProps = {
  sections: readonly QuestionnaireSection[];
  expandedIds: readonly string[];
  onExpandChange: (sectionId: string) => void;
  onEdit: (sectionId: string) => void;
  onRemove?: (sectionId: string) => void;
  pagination?: TableProps<Record<string, unknown>>['pagination'];
  disabled?: boolean;
};

export function QuestionnaireSectionsTable({ sections, expandedIds, onExpandChange, onEdit, onRemove, pagination, disabled = false }: QuestionnaireSectionsTableProps) {
  const rows = sections.map((section) => ({ ...section, count: section.questions.length }));
  return <div className="questionnaire-form__stack">
    <div><h2 className="questionnaire-form__heading">Seções</h2>
      <p className="questionnaire-form__description">Seções cadastradas nesta versão do artefato.</p></div>
    <Table aria-label="Seções do artefato" rows={rows} size="small" pagination={pagination}
      expandedRows={rows.filter((row) => expandedIds.includes(row.id))} onExpandChange={(row) => onExpandChange(row.id)}
      labels={{ actions: '', empty: 'Nenhuma seção cadastrada', expand: 'Expandir questões da seção' }}
      columns={[
        { key: 'id', label: 'ID da seção' }, { key: 'title', label: 'Título' },
        { key: 'count', label: 'Questões', render: (_, row) => `${row.count} ${row.count === 1 ? 'questão' : 'questões'}` },
        { variant: 'actions', label: 'Ações', render: (_, row) => <div className="questionnaire-sections-table__actions">
          <Button type="button" variant="outlined" size="small" disabled={disabled} onClick={() => onEdit(row.id)}>Editar</Button>
          {onRemove && <Button type="button" variant="outlined" color="danger" size="small" disabled={disabled} onClick={() => onRemove(row.id)}>Excluir</Button>}
        </div> },
      ]}
      collapsible={(row) => <Table aria-label={`Questões de ${row.title}`} border={false} size="small" rows={row.questions.map((item) => ({
        id: item.id, index: item.index || '—', title: item.title || '—',
        type: item.type === 'group' ? 'Grupo' : item.type === 'table' ? 'Tabela' : 'Simples',
      }))} columns={[{ key: 'id', label: 'ID' }, { key: 'index', label: 'Índice' }, { key: 'title', label: 'Título' }, { key: 'type', label: 'Tipo' }]} />} />
  </div>;
}
