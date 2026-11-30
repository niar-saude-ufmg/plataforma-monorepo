import type { ChangeEvent } from 'react';
import { Button, Checkbox, Icon, Input, Table, Textarea, niar, type TableColumn } from '@niar/ui';
import type { QuestionnaireTable as TableDefinition, QuestionnaireTableRow } from '@niar/contracts';

export type QuestionnaireTableProps = { table: TableDefinition; rows: QuestionnaireTableRow[]; readOnly?: boolean; onChange?: (rows: QuestionnaireTableRow[]) => void };

export function QuestionnaireTable({ table, rows, readOnly = false, onChange }: QuestionnaireTableProps) {
  const updateCell = (id: string, column: string, value: string) => onChange?.(rows.map((row) => row.id === id ? { ...row, values: { ...row.values, [column]: value } } : row));
  type Row = { id: string; source: QuestionnaireTableRow } & Record<string, unknown>;
  const viewRows: Row[] = rows.map((row) => ({ id: row.id, source: row }));
  const columns: TableColumn<Row>[] = table.columns.map((column) => ({
    key: `column:${column.id}`, label: column.label, render: (_, viewRow) => {
      const row = viewRow.source;
      const value = row.values[column.id] ?? '';
      if (readOnly) return <span className="questionnaire-readonly">{value || 'Não preenchido'}</span>;
      const props = { fullWidth: true, value, onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => updateCell(row.id, column.id, event.target.value) };
      return column.type === 'textarea' ? <Textarea {...props} minRows={2} slotProps={{ htmlInput: { 'aria-label': column.label } }} /> : <Input {...props} aria-label={column.label} />;
    },
  }));
  const reference = table.reference;
  if (reference) columns.push({ key: 'reference:selected', label: 'Aplicar', render: (_, { source: row }) => <Checkbox
    checked={row.selected === true}
    disabled={readOnly || (!row.selected && (!row.values[reference.id_column]?.trim() || !row.values[reference.value_column]?.trim()))}
    slotProps={{ input: { 'aria-label': 'Aplicar' } }} onChange={(_, checked) => onChange?.(rows.map((item) => item.id === row.id ? { ...item, selected: checked } : item))} /> });
  const addRow = () => {
    const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) => part.toString(16)).join('-');
    onChange?.([...rows, { id, values: Object.fromEntries(table.columns.map(({ id }) => [id, ''])), ...(table.reference ? { selected: false } : {}) }]);
  };
  return <div className="questionnaire-table">
    <Table columns={columns} rows={viewRows} aria-label={table.title || table.label} labels={{ empty: 'Nenhuma linha adicionada' }} />
    {!readOnly && <div className="questionnaire-table__actions">
      <Button variant="outlined" color="secondary" aria-label="Adicionar linha" onClick={addRow} disabled={rows.length >= 1000}
        sx={{ minWidth: niar.spacing['3xl'], width: niar.spacing['3xl'], height: niar.spacing['3xl'], padding: 0 }}><Icon name="add" sx={{ fontSize: niar.spacing.md }} /></Button>
      <Button variant="outlined" color="secondary" aria-label="Remover última linha" onClick={() => onChange?.(rows.slice(0, -1))} disabled={rows.length === 0}
        sx={{ minWidth: niar.spacing['3xl'], width: niar.spacing['3xl'], height: niar.spacing['3xl'], padding: 0 }}><Icon name="delete" sx={{ fontSize: niar.spacing.md }} /></Button>
    </div>}
  </div>;
}
