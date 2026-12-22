import { useId, type ReactNode } from 'react';
import { QUESTIONNAIRE_QUESTION_TYPES, QUESTIONNAIRE_QUESTION_TYPE_LABELS, type QuestionnaireGroupField, type QuestionnaireQuestionType } from '@niar/contracts';
import { Checkbox, Select, Textarea } from '@niar/ui';
import { QuestionnaireItemCard } from '../QuestionnaireItemCard/QuestionnaireItemCard';

export type QuestionnaireGroupFieldEditorProps = {
  value: QuestionnaireGroupField;
  onChange: (value: QuestionnaireGroupField) => void;
  onKindChange: (kind: 'simple' | 'table') => void;
  onQuestionTypeChange: (type: QuestionnaireQuestionType) => void;
  disabled?: boolean;
  children?: ReactNode;
  errors?: Partial<Record<'label' | 'type', string>>;
};

/** O grupo não repete índice/título; tabelas recebem seus campos por children. */
export function QuestionnaireGroupFieldEditor({ value, onChange, onKindChange, onQuestionTypeChange, disabled = false, children, errors = {} }: QuestionnaireGroupFieldEditorProps) {
  const id = useId();
  return <QuestionnaireItemCard aria-label={value.label || 'Item do grupo'}>
    <div className="questionnaire-form__group-field-row">
      <Select id={`${id}-kind`} label="Tipo do item" fullWidth disabled={disabled}
        value={value.type === 'table' ? 'table' : 'simple'} options={[{ value: 'simple', label: 'Simples' }, { value: 'table', label: 'Tabela' }]}
        onChange={(event) => {
          if (event.target.value === 'simple' || event.target.value === 'table') onKindChange(event.target.value);
        }} />
      {value.type !== 'table' && <Select id={`${id}-type`} label="Tipo de resposta" fullWidth value={value.type} disabled={disabled}
        error={Boolean(errors.type)} helperText={errors.type}
        options={QUESTIONNAIRE_QUESTION_TYPES.map((type) => ({ value: type, label: QUESTIONNAIRE_QUESTION_TYPE_LABELS[type] }))}
        onChange={(event) => {
          const type = QUESTIONNAIRE_QUESTION_TYPES.find((option) => option === event.target.value);
          if (type) onQuestionTypeChange(type);
        }} />}
    </div>
    {value.type !== 'table' && <>
      <Textarea id={`${id}-label`} label="Enunciado" value={value.label} minRows={3} disabled={disabled} fullWidth
        error={Boolean(errors.label)} helperText={errors.label} onChange={(event) => onChange({ ...value, label: event.target.value })} />
      <Textarea id={`${id}-description`} label="Descrição · opcional" value={value.description ?? ''} minRows={2} disabled={disabled} fullWidth
        onChange={(event) => onChange({ ...value, description: event.target.value })} />
      <Checkbox label="Resposta obrigatória" checked={value.required ?? false} disabled={disabled}
        onChange={(_, checked) => onChange({ ...value, required: checked })} />
    </>}
    {children}
  </QuestionnaireItemCard>;
}
