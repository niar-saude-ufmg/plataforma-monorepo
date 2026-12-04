import { useId } from 'react';
import { QUESTIONNAIRE_QUESTION_TYPE_LABELS, QUESTIONNAIRE_TEXT_TYPES, type QuestionnaireTableColumn } from '@niar/contracts';
import { Input, RadioGroup } from '@niar/ui';
import { QuestionnaireItemActions } from '../QuestionnaireItemActions/QuestionnaireItemActions';
import '../QuestionnaireForm.scss';

export type QuestionnaireColumnEditorRow = { editorId: string; value: QuestionnaireTableColumn; errors?: Partial<Record<'id' | 'label' | 'type', string>> };
export type QuestionnaireColumnsEditorProps = {
  tableId: string;
  rows: readonly QuestionnaireColumnEditorRow[];
  onTableIdChange: (id: string) => void;
  onChange: (editorId: string, value: QuestionnaireTableColumn) => void;
  onAdd: (afterEditorId?: string) => void;
  onRemove: (editorId: string) => void;
  disabled?: boolean;
  idError?: string;
};

export function QuestionnaireColumnsEditor({ tableId, rows, onTableIdChange, onChange, onAdd, onRemove, disabled = false, idError }: QuestionnaireColumnsEditorProps) {
  const id = useId();
  return <div className="questionnaire-form__stack">
    <div className="questionnaire-form__short-field">
      <Input id={`${id}-table`} label="ID da tabela" value={tableId} disabled={disabled} fullWidth error={Boolean(idError)} helperText={idError}
        onChange={(event) => onTableIdChange(event.target.value)} />
    </div>
    {rows.map(({ editorId, value, errors = {} }, position) => <div key={editorId} className="questionnaire-form__column-row" role="group" aria-label={`Coluna ${position + 1}`}>
      <Input id={`${id}-${editorId}-id`} label="ID da coluna" value={value.id} disabled={disabled} fullWidth error={Boolean(errors.id)} helperText={errors.id}
        onChange={(event) => onChange(editorId, { ...value, id: event.target.value })} />
      <Input id={`${id}-${editorId}-label`} label="Nome da coluna" value={value.label} disabled={disabled} fullWidth error={Boolean(errors.label)} helperText={errors.label}
        onChange={(event) => onChange(editorId, { ...value, label: event.target.value })} />
      <div>
        <RadioGroup label="Tipo de resposta" aria-label={`Tipo de resposta da coluna ${position + 1}`} name={`${id}-${editorId}-type`} row value={value.type}
          options={QUESTIONNAIRE_TEXT_TYPES.map((type) => ({ value: type, label: QUESTIONNAIRE_QUESTION_TYPE_LABELS[type], disabled }))}
          onChange={(_, selected) => {
            const type = QUESTIONNAIRE_TEXT_TYPES.find((option) => option === selected);
            if (type) onChange(editorId, { ...value, type });
          }} />
        {errors.type && <p className="questionnaire-form__error" role="alert">{errors.type}</p>}
      </div>
      <QuestionnaireItemActions disabled={disabled} addLabel={`Adicionar coluna após ${position + 1}`} removeLabel={`Remover coluna ${position + 1}`}
        onAdd={() => onAdd(editorId)} onRemove={rows.length > 1 ? () => onRemove(editorId) : undefined} />
    </div>)}
    {rows.length === 0 && <QuestionnaireItemActions disabled={disabled} addLabel="Adicionar coluna" onAdd={() => onAdd()} />}
  </div>;
}
