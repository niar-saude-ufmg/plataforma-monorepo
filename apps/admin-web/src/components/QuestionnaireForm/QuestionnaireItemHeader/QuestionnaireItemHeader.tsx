import { useId } from 'react';
import { Input, Select } from '@niar/ui';
import '../QuestionnaireForm.scss';

export type QuestionnaireItemKind = 'simple' | 'group' | 'table';
export type QuestionnaireItemHeaderProps = {
  kind: QuestionnaireItemKind;
  index?: string;
  title?: string;
  disabled?: boolean;
  onKindChange: (kind: QuestionnaireItemKind) => void;
  onChange: (value: { index?: string; title?: string }) => void;
  errors?: Partial<Record<'index' | 'title', string>>;
};

export const QUESTIONNAIRE_ITEM_KIND_OPTIONS = [
  { value: 'simple', label: 'Simples' }, { value: 'group', label: 'Grupo' }, { value: 'table', label: 'Tabela' },
] satisfies { value: QuestionnaireItemKind; label: string }[];

export function QuestionnaireItemHeader({ kind, index = '', title = '', disabled = false, onKindChange, onChange, errors = {} }: QuestionnaireItemHeaderProps) {
  const id = useId();
  return <>
    <div className="questionnaire-form__item-header">
      <Select id={`${id}-kind`} label="Tipo de questão" value={kind} options={QUESTIONNAIRE_ITEM_KIND_OPTIONS} disabled={disabled} fullWidth
        onChange={(event) => {
          const option = QUESTIONNAIRE_ITEM_KIND_OPTIONS.find(({ value }) => value === event.target.value);
          if (option) onKindChange(option.value);
        }} />
      <Input id={`${id}-index`} label="Índice" value={index} disabled={disabled} error={Boolean(errors.index)} helperText={errors.index} fullWidth
        onChange={(event) => onChange({ index: event.target.value, title })} />
    </div>
    <Input id={`${id}-title`} label="Título" value={title} disabled={disabled} error={Boolean(errors.title)} helperText={errors.title} fullWidth
      onChange={(event) => onChange({ index, title: event.target.value })} />
  </>;
}
