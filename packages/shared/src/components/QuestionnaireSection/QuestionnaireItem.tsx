import { useId } from 'react';
import type { QuestionnaireAnswerValue, QuestionnaireGroupAnswers, QuestionnaireGroupField, QuestionnaireItem as Item, QuestionnaireSimpleAnswer, QuestionnaireTableRow } from '@niar/contracts';
import { QuestionnaireTable } from './QuestionnaireTable';
import { QuestionnaireInformation } from './QuestionnaireInformation';
import { QUESTIONNAIRE_FIELD_COMPONENTS } from './QuestionnaireFields';

export type QuestionnaireItemProps = { item: Item; value?: QuestionnaireAnswerValue; showHeading?: boolean; showInformation?: boolean; readOnly?: boolean; onChange?: (value: QuestionnaireAnswerValue) => void };
const groupField = (field: QuestionnaireGroupField): Item => ({ ...field, required: field.required ?? false });

/** Índice e título iguais na definição aparecem uma vez só. */
export function questionnaireItemHeading(item: { index?: string; title?: string }) {
  const index = item.index?.replace(/\.$/, '');
  const title = item.title?.trim();
  if (index && title && index.toLowerCase() === title.toLowerCase()) return title;
  return [index, title].filter(Boolean).join('. ');
}

export function QuestionnaireItem({ item, value, showHeading = true, showInformation = true, readOnly = false, onChange }: QuestionnaireItemProps) {
  const inputId = useId();
  const labelId = `${inputId}-label`;
  const heading = questionnaireItemHeading(item);
  let content;
  if (item.type === 'group') {
    const answers: QuestionnaireGroupAnswers = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    content = <div className="questionnaire-group">{item.fields.map((field) => <QuestionnaireItem key={field.id} item={groupField(field)} value={answers[field.id]} readOnly={readOnly}
      onChange={(answer) => onChange?.({ ...answers, [field.id]: answer } as QuestionnaireGroupAnswers)} />)}</div>;
  } else if (item.type === 'table') {
    const rows = Array.isArray(value) ? value.filter((row): row is QuestionnaireTableRow => typeof row === 'object' && row !== null && 'values' in row) : [];
    content = <QuestionnaireTable table={item} rows={rows} readOnly={readOnly} onChange={onChange} />;
  } else {
    const answer: QuestionnaireSimpleAnswer = typeof value === 'string' || (Array.isArray(value) && value.every((entry): entry is string => typeof entry === 'string')) ? value : '';
    if (readOnly) {
      const selected = Array.isArray(answer) ? answer : [answer];
      const labels = selected.filter(Boolean).map((entry) => 'options' in item ? item.options?.find((option) => option.id === entry)?.value ?? entry : entry);
      content = <p className="questionnaire-readonly">{labels.join(', ') || 'Não preenchido'}</p>;
    } else {
      const Field = QUESTIONNAIRE_FIELD_COMPONENTS[item.type];
      content = <Field question={item} id={inputId} labelledBy={labelId} value={answer} onChange={(answer) => onChange?.(answer)} />;
    }
  }
  return <div className="questionnaire-item">
    {showHeading && heading && <h3>{heading}</h3>}
    {showInformation && <QuestionnaireInformation information={item.information} />}
    {item.type !== 'group' && (readOnly || item.type === 'table' || item.type === 'checkbox') && <p id={labelId} className="questionnaire-label">{item.label}{item.required ? ' *' : ''}</p>}
    {content}
  </div>;
}
