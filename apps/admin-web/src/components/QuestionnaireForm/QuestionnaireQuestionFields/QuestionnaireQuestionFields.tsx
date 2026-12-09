import { useId } from 'react';
import { QUESTIONNAIRE_QUESTION_TYPES, QUESTIONNAIRE_QUESTION_TYPE_LABELS, type QuestionnaireQuestion } from '@niar/contracts';
import { Checkbox, Select, Textarea } from '@niar/ui';
import '../QuestionnaireForm.scss';

export type QuestionnaireQuestionFieldsProps = {
  value: QuestionnaireQuestion;
  onChange: (value: QuestionnaireQuestion) => void;
  onTypeChange: (type: QuestionnaireQuestion['type']) => void;
  disabled?: boolean;
  errors?: Partial<Record<'label' | 'type', string>>;
};

/** A troca de tipo é um evento: o hook decide como preservar/configurar alternativas. */
export function QuestionnaireQuestionFields({ value, onChange, onTypeChange, disabled = false, errors = {} }: QuestionnaireQuestionFieldsProps) {
  const id = useId();
  return <>
    <Textarea id={`${id}-label`} label="Enunciado" value={value.label} minRows={3} fullWidth disabled={disabled}
      error={Boolean(errors.label)} helperText={errors.label} onChange={(event) => onChange({ ...value, label: event.target.value })} />
    <div className="questionnaire-form__response-row">
      <Select id={`${id}-type`} label="Tipo de resposta" value={value.type} fullWidth disabled={disabled}
        options={QUESTIONNAIRE_QUESTION_TYPES.map((type) => ({ value: type, label: QUESTIONNAIRE_QUESTION_TYPE_LABELS[type] }))}
        error={Boolean(errors.type)} helperText={errors.type}
        onChange={(event) => {
          const type = QUESTIONNAIRE_QUESTION_TYPES.find((option) => option === event.target.value);
          if (type) onTypeChange(type);
        }} />
      <Checkbox label="Resposta obrigatória" checked={value.required} disabled={disabled}
        onChange={(_, checked) => onChange({ ...value, required: checked })} />
    </div>
  </>;
}
