import { useId } from 'react';
import { Input, Textarea } from '@niar/ui';
import '../QuestionnaireForm.scss';

export type QuestionnaireTableFieldsProps = {
  label: string;
  columnCount: string;
  onLabelChange: (label: string) => void;
  onColumnCountChange: (count: string) => void;
  disabled?: boolean;
  errors?: Partial<Record<'label' | 'columnCount', string>>;
};

export function QuestionnaireTableFields({ label, columnCount, onLabelChange, onColumnCountChange, disabled = false, errors = {} }: QuestionnaireTableFieldsProps) {
  const id = useId();
  return <>
    <Textarea id={`${id}-label`} label="Enunciado" value={label} minRows={3} disabled={disabled} fullWidth
      error={Boolean(errors.label)} helperText={errors.label} onChange={(event) => onLabelChange(event.target.value)} />
    <div className="questionnaire-form__short-field">
      <Input id={`${id}-count`} label="Quantidade de colunas" value={columnCount} disabled={disabled} fullWidth
        error={Boolean(errors.columnCount)} helperText={errors.columnCount}
        onChange={(event) => onColumnCountChange(event.target.value)} />
    </div>
    <p className="questionnaire-form__description">Na próxima etapa, cadastre o ID da tabela e o ID e nome de cada coluna.</p>
  </>;
}
