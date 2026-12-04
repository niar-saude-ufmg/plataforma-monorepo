import { useId } from 'react';
import type { QuestionnaireTableColumn, QuestionnaireTableReference } from '@niar/contracts';
import { Checkbox, Select } from '@niar/ui';
import '../QuestionnaireForm.scss';

export type QuestionnaireTableReferenceEditorProps = {
  value?: QuestionnaireTableReference;
  columns: readonly QuestionnaireTableColumn[];
  onChange: (value: QuestionnaireTableReference | undefined) => void;
  disabled?: boolean;
  errors?: Partial<Record<'id_column' | 'value_column', string>>;
};

/** Compor somente em tabelas individuais; o contrato de tabela no grupo não tem reference. */
export function QuestionnaireTableReferenceEditor({ value, columns, onChange, disabled = false, errors = {} }: QuestionnaireTableReferenceEditorProps) {
  const id = useId();
  return <div className="questionnaire-form__stack">
    <Checkbox label="Disponibilizar tabela como referência" checked={value !== undefined} disabled={disabled}
      onChange={(_, checked) => onChange(checked ? { id_column: '', value_column: '' } : undefined)} />
    {value && <div className="questionnaire-form__reference-row">
      {(['id_column', 'value_column'] as const).map((field) => <Select key={field} id={`${id}-${field}`} fullWidth
        label={field === 'id_column' ? 'Coluna de identificação' : 'Coluna de descrição'} value={value[field]} disabled={disabled}
        error={Boolean(errors[field])} helperText={errors[field]}
        options={[{ value: '', label: 'Selecione uma coluna', disabled: true }, ...columns.filter((column) => column.id).map((column) => ({ value: column.id, label: column.label || column.id,
          disabled: column.id === value[field === 'id_column' ? 'value_column' : 'id_column'],
        }))]}
        onChange={(event) => onChange({ ...value, [field]: event.target.value })} />)}
    </div>}
    <p className="questionnaire-form__description">Ao disponibilizar a tabela como referência, a coluna Aplicar é acrescentada automaticamente no preenchimento. Configure somente as colunas de identificação e descrição.</p>
  </div>;
}
