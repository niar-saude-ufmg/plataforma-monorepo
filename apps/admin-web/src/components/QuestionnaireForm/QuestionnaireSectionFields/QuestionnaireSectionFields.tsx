import { useId } from 'react';
import type { QuestionnaireSection } from '@niar/contracts';
import { Checkbox, Input, Select, Textarea } from '@niar/ui';
import '../QuestionnaireForm.scss';

export type QuestionnaireSectionFieldsValue = Omit<QuestionnaireSection, 'questions'>;
export type QuestionnaireSectionFieldsProps = {
  value: QuestionnaireSectionFieldsValue;
  onChange: (value: QuestionnaireSectionFieldsValue) => void;
  referenceOptions: readonly { value: string; label: string }[];
  disabled?: boolean;
  errors?: Partial<Record<'id' | 'index' | 'title' | 'description' | 'reference', string>>;
};

export function QuestionnaireSectionFields({ value, onChange, referenceOptions, disabled = false, errors = {} }: QuestionnaireSectionFieldsProps) {
  const id = useId();
  return <div className="questionnaire-form__stack">
    <div className="questionnaire-form__section-row">
      {(['id', 'index', 'title'] as const).map((field) => <Input key={field} id={`${id}-${field}`} fullWidth
        label={{ id: 'ID da seção', index: 'Índice', title: 'Título' }[field]} value={value[field] ?? ''} disabled={disabled}
        error={Boolean(errors[field])} helperText={errors[field]} onChange={(event) => onChange({ ...value, [field]: event.target.value })} />)}
    </div>
    <Textarea id={`${id}-description`} label="Enunciado da seção" minRows={3} fullWidth value={value.description ?? ''} disabled={disabled}
      error={Boolean(errors.description)} helperText={errors.description} onChange={(event) => onChange({ ...value, description: event.target.value })} />
    <Checkbox label="Adicionar referência" checked={value.reference !== undefined} disabled={disabled}
      onChange={(_, checked) => {
        const { reference: _reference, ...rest } = value;
        onChange(checked ? { ...rest, reference: { table_id: '' } } : rest);
      }} />
    {value.reference && <>
      <div className="questionnaire-form__short-field"><Select id={`${id}-reference`} label="Tabela de referência" fullWidth
        value={value.reference.table_id} disabled={disabled} error={Boolean(errors.reference)} helperText={errors.reference}
        options={[{ value: '', label: 'Selecione uma tabela', disabled: true }, ...referenceOptions]}
        onChange={(event) => onChange({ ...value, reference: { table_id: event.target.value } })} /></div>
      <p className="questionnaire-form__description">A seção será apresentada para cada linha marcada na coluna de seleção da tabela de referência. Os campos da seção serão os mesmos em todas as ocorrências.</p>
    </>}
  </div>;
}
