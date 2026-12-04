import { useId } from 'react';
import {
  QUESTIONNAIRE_INFORMATION_SEVERITIES,
  QUESTIONNAIRE_INFORMATION_SEVERITY_LABELS,
  type QuestionnaireInformation,
} from '@niar/contracts';
import { Checkbox, Input, Select, Textarea } from '@niar/ui';
import '../QuestionnaireForm.scss';

export type QuestionnaireInformationEditorProps = {
  value?: QuestionnaireInformation;
  onChange: (value: QuestionnaireInformation | undefined) => void;
  label?: string;
  disabled?: boolean;
  errors?: Partial<Record<'title' | 'content' | 'severity', string>>;
};

export function QuestionnaireInformationEditor({ value, onChange, label = 'Adicionar informação', disabled = false, errors = {} }: QuestionnaireInformationEditorProps) {
  const id = useId();
  const inactive = disabled || value === undefined;
  const current = value ?? { severity: 'info', content: '' };
  return <div className="questionnaire-information-editor">
    <Checkbox label={label} checked={value !== undefined} disabled={disabled}
      onChange={(_, checked) => onChange(checked ? current : undefined)} />
    <div className="questionnaire-form__information-row">
      <Select id={`${id}-severity`} label="Tipo da informação" value={value?.severity ?? ''} disabled={inactive}
        error={Boolean(errors.severity)} helperText={errors.severity} fullWidth
        options={[{ value: '', label: 'Selecione uma opção', disabled: true }, ...QUESTIONNAIRE_INFORMATION_SEVERITIES.map((severity) => ({ value: severity, label: QUESTIONNAIRE_INFORMATION_SEVERITY_LABELS[severity] }))]}
        onChange={(event) => {
          const severity = QUESTIONNAIRE_INFORMATION_SEVERITIES.find((option) => option === event.target.value);
          if (severity) onChange({ ...current, severity });
        }} />
      <Input id={`${id}-title`} label="Título da informação · opcional" value={value?.title ?? ''} disabled={inactive}
        error={Boolean(errors.title)} helperText={errors.title} fullWidth
        onChange={(event) => {
          const { title: _title, ...rest } = current;
          onChange(event.target.value ? { ...rest, title: event.target.value } : rest);
        }} />
    </div>
    <Textarea id={`${id}-content`} label="Texto da informação" minRows={3} value={value?.content ?? ''}
      disabled={inactive} error={Boolean(errors.content)} helperText={errors.content} fullWidth
      onChange={(event) => onChange({ ...current, content: event.target.value })} />
  </div>;
}
