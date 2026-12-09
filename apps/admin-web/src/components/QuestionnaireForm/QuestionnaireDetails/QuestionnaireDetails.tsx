import { useId } from 'react';
import type { CreateQuestionnaireInput } from '@niar/contracts';
import { formatQuestionnaireVersion } from '@niar/contracts';
import { Checkbox, Input, ListText } from '@niar/ui';
import { QuestionnaireInformationEditor } from '../QuestionnaireInformationEditor/QuestionnaireInformationEditor';
import '../QuestionnaireForm.scss';

export type QuestionnaireDetailsValue = Pick<CreateQuestionnaireInput, 'key' | 'title' | 'use_in_project' | 'information'>;
export type QuestionnaireDetailsProps = {
  value: QuestionnaireDetailsValue;
  onChange: (value: QuestionnaireDetailsValue) => void;
  version?: number;
  identificationDisabled?: boolean;
  disabled?: boolean;
  errors?: Partial<Record<'key' | 'title', string>>;
};

export function QuestionnaireDetails({ value, onChange, version, identificationDisabled = false, disabled = false, errors = {} }: QuestionnaireDetailsProps) {
  const id = useId();
  return <div className="questionnaire-form__stack">
    <div className="questionnaire-form__details-row">
      <ListText items={[{ label: 'Versão', value: version === undefined ? 'Gerada automaticamente' : formatQuestionnaireVersion(version) }]} />
      <Input id={`${id}-title`} label="Nome do artefato" value={value.title} disabled={disabled || identificationDisabled} fullWidth
        error={Boolean(errors.title)} helperText={errors.title} onChange={(event) => onChange({ ...value, title: event.target.value })} />
      <Input id={`${id}-key`} label="Chave do artefato" value={value.key} disabled={disabled || identificationDisabled} fullWidth
        error={Boolean(errors.key)} helperText={errors.key ?? 'Use letras, números e _ (ex.: formulario_fiar).'}
        onChange={(event) => onChange({ ...value, key: event.target.value })} />
    </div>
    <Checkbox label="Usar como formulário na construção do projeto" checked={value.use_in_project ?? false} disabled={disabled}
      onChange={(_, checked) => onChange({ ...value, use_in_project: checked })} />
    <QuestionnaireInformationEditor value={value.information} label="Adicionar informação geral" disabled={disabled}
      onChange={(information) => {
        const { information: _information, ...rest } = value;
        onChange(information ? { ...rest, information } : rest);
      }} />
  </div>;
}
