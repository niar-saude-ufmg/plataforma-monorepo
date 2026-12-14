import type { ComponentType } from 'react';
import { Checkbox, Input, RadioGroup, Select, Textarea } from '@niar/ui';
import type { QuestionnaireQuestion, QuestionnaireGroupField, QuestionnaireQuestionType, QuestionnaireSimpleAnswer } from '@niar/contracts';

export type SimpleQuestion = QuestionnaireQuestion | Exclude<QuestionnaireGroupField, { type: 'table' }>;
export type QuestionnaireFieldProps = {
  question: SimpleQuestion; id: string; labelledBy: string;
  value: QuestionnaireSimpleAnswer; onChange: (value: QuestionnaireSimpleAnswer) => void;
};
const text = (value: QuestionnaireSimpleAnswer) => typeof value === 'string' ? value : '';
const options = (question: SimpleQuestion) => ('options' in question ? question.options ?? [] : []).map(({ id, value }) => ({ value: id, label: value }));

function TextField({ question, id, value, onChange }: QuestionnaireFieldProps) {
  return <Input id={id} label={question.label} fullWidth value={text(value)} required={question.required} helperText={question.description} onChange={(event) => onChange(event.target.value)} />;
}
function LongTextField({ question, id, value, onChange }: QuestionnaireFieldProps) {
  return <Textarea id={id} label={question.label} fullWidth value={text(value)} required={question.required} helperText={question.description} onChange={(event) => onChange(event.target.value)} />;
}
function RadioField({ question, id, value, onChange }: QuestionnaireFieldProps) {
  return <RadioGroup id={id} name={id} label={`${question.label}${question.required ? ' *' : ''}`} aria-label={question.label} aria-required={question.required} options={options(question)} value={text(value)} onChange={(_, selected) => onChange(selected)} />;
}
function SelectField({ question, id, value, onChange }: QuestionnaireFieldProps) {
  return <Select id={id} label={question.label} fullWidth value={text(value)} required={question.required} helperText={question.description}
    options={[{ value: '', label: 'Selecione' }, ...options(question)]} onChange={(event) => onChange(event.target.value)} />;
}
function CheckboxField({ question, labelledBy, value, onChange }: QuestionnaireFieldProps) {
  const selected = Array.isArray(value) ? value : [];
  return <div role="group" aria-labelledby={labelledBy}>{options(question).map((option) => <Checkbox key={option.value} label={option.label}
    checked={selected.includes(option.value)} onChange={(_, checked) => onChange(checked ? [...selected, option.value] : selected.filter((item) => item !== option.value))} />)}</div>;
}

/** Centraliza o de/para; conteúdo e alternativas são fornecidos pela definição. */
export const QUESTIONNAIRE_FIELD_COMPONENTS: Record<QuestionnaireQuestionType, ComponentType<QuestionnaireFieldProps>> = {
  text: TextField, textarea: LongTextField, radio: RadioField, checkbox: CheckboxField, select: SelectField,
};
