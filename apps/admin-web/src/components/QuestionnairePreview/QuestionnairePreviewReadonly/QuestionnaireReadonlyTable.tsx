import type { QuestionnaireTable, QuestionnaireGroupField } from '@niar/contracts';
import { Table } from '@niar/ui';

export type QuestionnaireReadonlyTableProps = {
  table: QuestionnaireTable | Extract<QuestionnaireGroupField, { type: 'table' }>;
};

export function QuestionnaireReadonlyTable({ table }: QuestionnaireReadonlyTableProps) {
  return <div className="questionnaire-readonly-table">
    <Table<Record<string, unknown>> aria-label={'title' in table ? table.title || table.label : table.label} size="small"
      columns={table.columns.map((column, position) => ({ key: `column:${position}`, label: column.label, render: () => '' }))}
      // Uma linha visual vazia representa a estrutura; não é uma resposta do projeto.
      rows={[{}]} />
  </div>;
}
