import { useId } from 'react';
import { Input } from '@niar/ui';
import type { QuestionnaireOption } from '@niar/contracts';
import { QuestionnaireItemActions } from '../QuestionnaireItemActions/QuestionnaireItemActions';
import '../QuestionnaireForm.scss';

export type QuestionnaireOptionEditorRow = { editorId: string; value: QuestionnaireOption; errors?: Partial<Record<'id' | 'value', string>> };
export type QuestionnaireOptionsEditorProps = {
  questionId: string;
  rows: readonly QuestionnaireOptionEditorRow[];
  onQuestionIdChange: (id: string) => void;
  onChange: (editorId: string, value: QuestionnaireOption) => void;
  onAdd: (afterEditorId?: string) => void;
  onRemove: (editorId: string) => void;
  disabled?: boolean;
  idError?: string;
};

export function QuestionnaireOptionsEditor({ questionId, rows, onQuestionIdChange, onChange, onAdd, onRemove, disabled = false, idError }: QuestionnaireOptionsEditorProps) {
  const id = useId();
  return <div className="questionnaire-form__stack">
    <div className="questionnaire-form__short-field">
      <Input id={`${id}-question`} label="ID da questão" value={questionId} disabled={disabled} fullWidth error={Boolean(idError)} helperText={idError}
        onChange={(event) => onQuestionIdChange(event.target.value)} />
    </div>
    {rows.map(({ editorId, value, errors = {} }, position) => <div key={editorId} className="questionnaire-form__option-row" role="group" aria-label={`Alternativa ${position + 1}`}>
      <Input id={`${id}-${editorId}-id`} label="ID da alternativa" value={value.id} disabled={disabled} fullWidth error={Boolean(errors.id)} helperText={errors.id}
        onChange={(event) => onChange(editorId, { ...value, id: event.target.value })} />
      <Input id={`${id}-${editorId}-value`} label="Alternativa" value={value.value} disabled={disabled} fullWidth error={Boolean(errors.value)} helperText={errors.value}
        onChange={(event) => onChange(editorId, { ...value, value: event.target.value })} />
      <QuestionnaireItemActions disabled={disabled} addLabel={`Adicionar alternativa após ${position + 1}`} removeLabel={`Remover alternativa ${position + 1}`}
        onAdd={() => onAdd(editorId)} onRemove={rows.length > 1 ? () => onRemove(editorId) : undefined} />
    </div>)}
    {rows.length === 0 && <QuestionnaireItemActions disabled={disabled} addLabel="Adicionar alternativa" onAdd={() => onAdd()} />}
  </div>;
}
