import { useId } from 'react';
import type { CreateProjectSectionTemplateInput } from '@niar/contracts';
import { Input, ListText } from '@niar/ui';
import '../ProjectTemplateForm.scss';

export type ProjectTemplateDetailsValue = Pick<CreateProjectSectionTemplateInput, 'template_key' | 'name'>;
export type ProjectTemplateDetailsProps = {
  value: ProjectTemplateDetailsValue;
  onChange: (value: ProjectTemplateDetailsValue) => void;
  version?: number;
  keyDisabled?: boolean;
  disabled?: boolean;
  errors?: Partial<Record<'template_key' | 'name', string>>;
};

export function ProjectTemplateDetails({ value, onChange, version, keyDisabled = false, disabled = false, errors = {} }: ProjectTemplateDetailsProps) {
  const id = useId();
  return <div className="project-template-details">
    <ListText items={[{ label: 'Versão', value: version === undefined ? 'Gerada automaticamente' : String(version) }]} />
    <Input id={`${id}-name`} label="Nome do template" value={value.name} disabled={disabled} fullWidth
      error={Boolean(errors.name)} helperText={errors.name} onChange={(event) => onChange({ ...value, name: event.target.value })} />
    <Input id={`${id}-key`} label="Chave do template" value={value.template_key} disabled={disabled || keyDisabled} fullWidth
      error={Boolean(errors.template_key)} helperText={errors.template_key} onChange={(event) => onChange({ ...value, template_key: event.target.value })} />
  </div>;
}
